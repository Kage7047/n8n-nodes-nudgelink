# n8n-nodes-nudgelink

Community nodes for [NudgeLink](https://nudgelink.co) in n8n. They use the same public API as the NudgeLink Zapier app: read campaigns, replies and leads, add companies to your do-not-contact list, and start workflows on new replies or leads.

Public API documentation: https://nudgelink.co/docs/api

> Status: 0.1.0. Install it from n8n: Settings → Community nodes → Install → `n8n-nodes-nudgelink`.

## Install

In n8n, open **Settings → Community nodes**, choose **Install**, enter `n8n-nodes-nudgelink` and confirm. Self-hosted n8n can also install it from the command line in the n8n user folder with `npm install n8n-nodes-nudgelink`.

## Credentials

Create the **NudgeLink API** credential with a personal API key:

1. In NudgeLink, open Settings → Integrations → API keys (only the account owner sees this card).
2. Create a key. Choose **Read only** or **Read and write**.
3. In n8n, add a **NudgeLink API** credential and paste the key. The key is sent as `Authorization: Bearer <key>`.

- **Read only** is enough for Get Many / Get Stats and for the triggers.
- **Read and write** is also needed for Do-Not-Contact → Add Companies.

n8n tests the credential with `GET /me`.

Keep the key secret. It is stored encrypted in n8n. Revoke it in NudgeLink if it leaks.

## Nodes

### NudgeLink (action)

| Resource | Operation | API call |
|---|---|---|
| Campaign | Get Many | `GET /campaigns` |
| Campaign | Get Stats (campaign ID) | `GET /campaigns/{id}/stats` |
| Reply | Get Many (since, limit) | `GET /replies` |
| Lead | Get Many (limit) | `GET /leads` |
| Do-Not-Contact | Add Companies (companies, reason) | `POST /exclusions` |

Reasons for Add Companies: customer, partner, competitor, manual.

### NudgeLink Trigger (polling)

Events: **New Reply**, **New Interested Reply** (replies NudgeLink classified as positive), **New Lead**.

- The first activation records the current newest item and emits nothing, so it does not replay history.
- Each poll emits only items it has not seen before, oldest first.
- In the editor's "Execute step" (manual mode) it returns the newest matching item so you can test the workflow.

## Example workflows

**1. Post new interested replies to Slack**
NudgeLink Trigger (New Interested Reply) → Slack (Send message: name, company and reply text from the trigger output).

**2. Copy new leads into a spreadsheet**
NudgeLink Trigger (New Lead) → Google Sheets (Append row).

**3. Stop contacting customers and partners**
Schedule Trigger (daily) → Google Sheets (Read rows of your customer list) → NudgeLink (Do-Not-Contact → Add Companies, reason: customer). Use a **Read and write** key for this.

**4. Weekly campaign numbers**
Schedule Trigger (weekly) → NudgeLink (Campaign → Get Many) → NudgeLink (Campaign → Get Stats for each ID) → Email or Slack.

## Known limits

- A poll reads at most 100 items. If more than 100 arrive between polls, the older ones are skipped.
- Lead Get Many returns one page only (no "return all").
- Polling is not instant. The interval is set by n8n's trigger schedule.
- Companies per Add Companies call: 50 at most. Emails and personal LinkedIn profiles are refused by the API.
- Errors come back as the API's messages.

## Development

```
npm install
npm run build   # builds dist/ with n8n-node build
npm run lint    # n8n-node lint
npm test        # node --test on the dedup logic
```

The node code reads no environment variables and no files. All data comes from node parameters and the credential. Pure dedup logic lives in `nodes/NudgeLinkTrigger/dedup.ts`.

## License

MIT. See LICENSE.
