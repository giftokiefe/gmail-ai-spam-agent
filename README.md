# Gmail AI Spam Agent 🤖

An AI-powered Gmail cleanup agent built with Google Apps Script and Claude AI (Haiku).
It automatically deletes newsletters, promotions, and subscription emails from your inbox
and permanently removes them after 7 days — all without you lifting a finger.

---

## What It Does

- Scans your inbox **every hour** and deletes spam, newsletters, and promotional emails
- Marks legitimate emails as **read** so your unread count stays clean
- **Never touches starred emails** — star anything you want to keep safe
- Permanently hard-deletes spam from trash after **7 days**
- One-time bulk clean to clear your existing inbox backlog

---

## How It Classifies Emails

The agent sends each email's sender, subject, and a short preview to Claude AI.
Claude marks it as **SPAM** if it is any of the following:
- Newsletters or subscription emails
- Promotional or marketing emails
- Platform announcements or product updates
- Re-engagement / "we miss you" emails
- Course updates (Udemy, Coursera, etc.)
- Social media notifications
- Digest or roundup emails

Claude marks it as **LEGIT** if it is:
- A direct personal message from a real person
- A transaction receipt or order confirmation
- An OTP, verification code, or security alert
- A direct reply to something you sent
- A time-sensitive action from a bank or official institution

---

## Requirements

- A Google account with Gmail
- An Anthropic API key (get one at console.anthropic.com — minimum $5 deposit)

---

## Setup Instructions

**Step 1 — Open Google Apps Script**
- Go to [script.google.com](https://script.google.com)
- Click **New project**
- Rename it to `Gmail AI Spam Agent`

**Step 2 — Paste the script**
- Delete everything in the editor
- Copy the full contents of `Code.gs` from this repo and paste it in
- Click **Ctrl + S** to save

**Step 3 — Add your API key**
- Go to [console.anthropic.com](https://console.anthropic.com) and create an API key
- In the script, find line 9:
- Replace `your-key-here` with your actual API key
- **Ctrl + S** to save

**Step 4 — Test it**
- Click inside the `testClassification` function
- Click **Run**
- Approve the Gmail permissions popup when it appears
- Check the Execution log — you should see correct SPAM/LEGIT verdicts

**Step 5 — Activate the automation**
- Click inside the `setupTriggers` function
- Click **Run**
- This sets up the hourly scan and nightly purge — you never need to run this again

**Step 6 — Clean your existing inbox (optional but recommended)**
- Click inside the `bulkCleanExistingInbox` function
- Click **Run**
- It will process your inbox in batches and pause itself before the 6-minute timeout
- Just keep clicking **Run** again each time it pauses until your inbox is clean

---

## Functions Reference

| Function | What it does |
|---|---|
| `testClassification` | Tests Claude on 4 sample emails to confirm setup is working |
| `setupTriggers` | Activates hourly scan + nightly purge (run once) |
| `scanInboxForSpam` | Manually trigger a single inbox scan |
| `bulkCleanExistingInbox` | One-time bulk clean of your existing inbox backlog |
| `purgeOldSpam` | Manually trigger the 7-day hard delete |
| `resetBulkCleanProgress` | Resets bulk clean progress to start from the beginning |

---

## Cost

Claude Haiku is extremely cheap — classifying 100 emails costs roughly $0.01–0.05.
For normal inbox volume, expect **under $1/month** in API costs.

---

## Important Notes

- Your Gmail data never leaves your Google account — only the sender, subject,
  and a short preview are sent to Claude for classification
- Starred emails are **never touched** under any circumstances
- If the agent deletes something it shouldn't, check your Gmail trash — 
  deleted emails stay there for 7 days before permanent deletion

---

## License

MIT — free to use, modify, and share.
