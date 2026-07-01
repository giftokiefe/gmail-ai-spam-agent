// ============================================
// GMAIL AI SPAM AGENT — Final Version
// ============================================

const CONFIG = {
  SPAM_LABEL: "AI-Spam",
  DAYS_BEFORE_HARD_DELETE: 7,
  MAX_EMAILS_PER_RUN: 50,
  CLAUDE_API_KEY: "your-key-here",
};

// ---- UTILITY: Get or create the AI-Spam label ----
function getOrCreateSpamLabel() {
  let label = GmailApp.getUserLabelByName(CONFIG.SPAM_LABEL);
  if (!label) {
    label = GmailApp.createLabel(CONFIG.SPAM_LABEL);
  }
  return label;
}

// ---- CLAUDE: Classify a single email ----
function classifyEmailWithClaude(from, subject, snippet) {
  const prompt = `You are my personal email assistant helping me keep a clean inbox.

Mark an email as SPAM if it is ANY of the following:
- A newsletter or subscription email
- A promotional or marketing email
- A platform announcement, product update, or feature release
- A "we miss you" or re-engagement email
- Any email with an unsubscribe option that isn't a direct personal message
- Bulk emails from apps, tools, or platforms I signed up for
- Course or educational platform updates (Udemy, Coursera, etc.)
- Social media notifications
- Digest or roundup emails

Mark as LEGIT only if it is:
- A direct personal message from a real person
- A transaction receipt or order confirmation I need for records
- An OTP, verification code, or security alert
- A direct reply to something I sent
- A time-sensitive action required from a bank or official institution

Analyze this email and reply with ONLY one word: SPAM or LEGIT.

From: ${from}
Subject: ${subject}
Preview: ${snippet}

Reply with SPAM or LEGIT only.`;

  const payload = {
    model: "claude-haiku-4-5-20251001",
    max_tokens: 10,
    messages: [{ role: "user", content: prompt }]
  };

  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": CONFIG.CLAUDE_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", options);
    
    const data = JSON.parse(response.getContentText());
    const verdict = data.content[0].text.trim().toUpperCase();
    Logger.log(`Verdict: ${verdict} | From: ${from} | Subject: ${subject}`);
    return verdict === "SPAM";
  } catch (e) {
    Logger.log(`Claude API error: ${e}`);
    return false;
  }
}

// ---- MAIN: Scan inbox and delete spam immediately ----
function scanInboxForSpam() {
  const label = getOrCreateSpamLabel();
  const threads = GmailApp.getInboxThreads(0, CONFIG.MAX_EMAILS_PER_RUN);

  let spamCount = 0;
  let skippedStarred = 0;

  threads.forEach(thread => {
    const msg = thread.getMessages()[0];

    if (msg.isStarred()) {
      skippedStarred++;
      return;
    }

    const from = msg.getFrom();
    const subject = msg.getSubject();
    const snippet = msg.getPlainBody().substring(0, 300);

    const isSpam = classifyEmailWithClaude(from, subject, snippet);

    if (isSpam) {
      thread.addLabel(label);
      thread.moveToTrash();
      spamCount++;
      Logger.log(`🗑️ Deleted: ${subject}`);
    } else {
      thread.markRead();
      Logger.log(`📖 Marked read: ${subject}`);
    }
  });

  Logger.log(`✅ Scan complete. Deleted: ${spamCount} | Starred (skipped): ${skippedStarred}`);
}

// ---- PURGE: Hard delete AI-Spam in trash older than 7 days ----
function purgeOldSpam() {
  const query = `label:AI-Spam in:trash older_than:7d`;
  const threads = GmailApp.search(query);

  let purgeCount = 0;

  threads.forEach(thread => {
    const msg = thread.getMessages()[0];
    if (msg.isStarred()) return;
    thread.moveToTrash();
    purgeCount++;
    Logger.log(`💀 Hard deleted: ${thread.getFirstMessageSubject()}`);
  });

  Logger.log(`✅ Purge complete. Hard deleted: ${purgeCount} threads`);
}

// ---- SETUP: Create automatic triggers ----
function setupTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger("scanInboxForSpam")
    .timeBased()
    .everyHours(1)
    .create();

  ScriptApp.newTrigger("purgeOldSpam")
    .timeBased()
    .everyDays(1)
    .atHour(2)
    .create();

  Logger.log("✅ Triggers set: scanInboxForSpam (hourly) + purgeOldSpam (daily 2am)");
}

// ---- BULK CLEAN: Resume-aware inbox cleaner ----
function bulkCleanExistingInbox() {
  const label = getOrCreateSpamLabel();
  const batchSize = 50;
  const maxRunTime = 5.5 * 60 * 1000;
  const startTime = Date.now();

  const props = PropertiesService.getScriptProperties();
  let start = parseInt(props.getProperty("bulkCleanStart") || "0");

  Logger.log(`▶️ Resuming from email index: ${start}`);

  let totalDeleted = 0;

  while (true) {
    if (Date.now() - startTime > maxRunTime) {
      props.setProperty("bulkCleanStart", String(start));
      Logger.log(`⏸️ Paused at index ${start}. Run again to continue.`);
      Logger.log(`🗑️ Deleted this run: ${totalDeleted}`);
      return;
    }

    const threads = GmailApp.getInboxThreads(start, batchSize);

    if (threads.length === 0) {
      props.deleteProperty("bulkCleanStart");
      Logger.log(`✅ Bulk clean complete! Total deleted this run: ${totalDeleted}`);
      return;
    }

    threads.forEach(thread => {
      const msg = thread.getMessages()[0];

      if (msg.isStarred()) {
        start++;
        return;
      }

      const from = msg.getFrom();
      const subject = msg.getSubject();
      const snippet = msg.getPlainBody().substring(0, 300);

      const isSpam = classifyEmailWithClaude(from, subject, snippet);

      if (isSpam) {
        thread.addLabel(label);
        thread.moveToTrash();
        totalDeleted++;
        Logger.log(`🗑️ Deleted: ${subject}`);
      } else {
        thread.markRead();
        start++;
        Logger.log(`📖 Marked read: ${subject}`);
      }
    });

    Utilities.sleep(500);
  }
}

// ---- UTILITY: Reset bulk clean progress ----
function resetBulkCleanProgress() {
  PropertiesService.getScriptProperties().deleteProperty("bulkCleanStart");
  Logger.log("🔄 Progress reset. Next run starts from beginning.");
}

// ---- TEST: Classify sample emails ----
function testClassification() {
  const tests = [
    { from: "tim@techwithtim.net", subject: "how I practiced LeetCode for coding interviews", snippet: "Hey there, one thing that helped me a lot..." },
    { from: "no-reply@pocketapp.com", subject: "Let's get you back into your account", snippet: "Hello again Okiefe, we understand that being away..." },
    { from: "no-reply@e.udemymail.com", subject: "Learn Future-Proof AI Engineering Skills Today", snippet: "New Promotional Announcement from 365 Careers..." },
    { from: "sender@bank.com", subject: "Your transaction receipt", snippet: "Your transfer of ₦50,000 was successful..." },
  ];

  tests.forEach(t => {
    const isSpam = classifyEmailWithClaude(t.from, t.subject, t.snippet);
    Logger.log(`${isSpam ? "🗑️ SPAM" : "✅ LEGIT"} — ${t.subject}`);
  });
}
