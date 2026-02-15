# Replier — Setup & Deployment Guide

## Prerequisites

- **Node.js 18.x – 22.x** (Plesk Phusion Passenger must be configured for a supported version)
- **npm** (bundled with Node.js)
- A Plesk hosting account with **Node.js support** enabled
- A domain or subdomain pointed to your Plesk server (e.g. `replier.yourdomain.com`)

---

## What You Need to Provide

Before we can go live, you'll need to gather these credentials and values. **I cannot generate these for you** — they come from your accounts:

### 1. Google Gemini API Key

| Item               | Where to get it                                                               |
| ------------------ | ----------------------------------------------------------------------------- |
| **Gemini API Key** | [Google AI Studio](https://makersuite.google.com/app/apikey) → Create API Key |

> If you have Google One Pro, this gives you 60 requests/minute at no additional cost.

### 2. Meta / Threads API Credentials

You need a **Meta Developer App** with the Threads product enabled:

| Item                                | Where to get it                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| **Meta App ID**                     | [Meta for Developers](https://developers.facebook.com/) → Your App → App Dashboard |
| **Meta App Secret**                 | Same dashboard → Settings → Basic → App Secret                                     |
| **Threads User ID**                 | After OAuth, call `GET https://graph.threads.net/v1.0/me?access_token=TOKEN`       |
| **Threads Long-Lived Access Token** | Complete the OAuth flow (see below)                                                |

#### OAuth Flow to Get Your Threads Token

1. Go to [developers.facebook.com](https://developers.facebook.com/) → create or select an app
2. Add the **Threads** product to the app
3. Under Threads → Settings, set your **Redirect URI** (e.g. `https://replier.yourdomain.com/callback`)
4. Request these permissions: `threads_basic`, `threads_content_publish`, `threads_reply_management`
5. Go through the OAuth authorization flow to get a **short-lived token**
6. Exchange it for a **long-lived token** (60 days):

```bash
curl "https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=YOUR_APP_SECRET&access_token=YOUR_SHORT_LIVED_TOKEN"
```

7. Save the returned `access_token` — this is your long-lived token

### 3. Hosting & Domain Info

| Item                      | What to provide                                                      |
| ------------------------- | -------------------------------------------------------------------- |
| **Domain/subdomain**      | The URL where replier will live (e.g. `replier.yourdomain.com`)      |
| **Plesk Node.js version** | Which Node.js version is available in your Plesk panel (must be 18+) |
| **SSL certificate**       | Ensure the domain has SSL (Plesk → Let's Encrypt or your own cert)   |

### 4. Security

| Item                   | How to generate                                                                 |
| ---------------------- | ------------------------------------------------------------------------------- |
| **n8n Encryption Key** | Run: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| **n8n Admin Password** | Choose a strong password for the n8n editor UI                                  |

### 5. Optional (but recommended)

| Item                  | Purpose                                        |
| --------------------- | ---------------------------------------------- |
| **Slack Webhook URL** | Error/success notifications                    |
| **SMTP credentials**  | Email notifications as an alternative to Slack |

---

## Local Development Setup

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/replier.git
cd replier
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in all required values (see "What You Need to Provide" above).

### 3. Validate Setup

```bash
npm run setup
```

This runs a check script that verifies all required env vars are set.

### 4. Start n8n Locally

```bash
npm start
```

n8n will start on `http://localhost:5678`. Open it in your browser.

### 5. Import Workflows

Either use the CLI:

```bash
npm run import:workflows
```

Or in the n8n UI: **Settings → Import from File** → select each file in `workflows/`.

### 6. No Credential Setup Needed

The workflows read all API keys and tokens directly from your environment variables (`.env`). **You do not need to configure any credentials in the n8n UI.** Just make sure your `.env` is filled in correctly.

### 7. Test the Form

Navigate to the form trigger URL shown in n8n (e.g. `http://localhost:5678/form/replier-form`) and submit a test.

---

## Deploying to Plesk (Phusion Passenger)

### 1. Create Node.js Application in Plesk

1. Log into Plesk → **Websites & Domains**
2. Select your domain/subdomain → **Node.js**
3. Set:
   - **Node.js version**: 18.x or 20.x (LTS recommended)
   - **Application mode**: Production
   - **Document root**: `/replier` (or wherever you upload the project)
   - **Application root**: same as document root
   - **Application startup file**: `app.js`

### 2. Upload Project Files

Upload the project to your Plesk server via:

- Git (recommended): set up Git deployment in Plesk
- SFTP/SSH: upload all files except `node_modules/`

### 3. Install Dependencies on Server

In Plesk → Node.js panel, click **"Run NPM Install"**, or SSH in:

```bash
cd /var/www/vhosts/yourdomain.com/replier
npm install --production
```

### 4. Set Environment Variables

In Plesk → Node.js → **Environment Variables**, add every variable from your `.env` file:

| Variable                  | Value                          |
| ------------------------- | ------------------------------ |
| `N8N_ENCRYPTION_KEY`      | (your generated key)           |
| `N8N_HOST`                | replier.yourdomain.com         |
| `N8N_PROTOCOL`            | https                          |
| `WEBHOOK_URL`             | https://replier.yourdomain.com |
| `N8N_BASIC_AUTH_ACTIVE`   | true                           |
| `N8N_BASIC_AUTH_USER`     | admin                          |
| `N8N_BASIC_AUTH_PASSWORD` | (your password)                |
| `GENERIC_TIMEZONE`        | America/New_York               |
| `EXECUTIONS_DATA_PRUNE`   | true                           |
| `EXECUTIONS_DATA_MAX_AGE` | 168                            |
| `GOOGLE_GEMINI_API_KEY`   | (your key)                     |
| `META_APP_ID`             | (your app id)                  |
| `META_APP_SECRET`         | (your secret)                  |
| `THREADS_USER_ID`         | (your user id)                 |
| `THREADS_ACCESS_TOKEN`    | (your token)                   |

> **Important**: Do NOT commit `.env` to Git. Set these directly in Plesk's environment variable panel.

### 5. Restart Application

Click **"Restart App"** in the Plesk Node.js panel, or:

```bash
touch tmp/restart.txt
```

### 6. Verify

- Visit `https://replier.yourdomain.com` — you should see the n8n login screen
- Log in with your basic auth credentials
- Import workflows and configure credentials in the n8n UI
- Test the form: `https://replier.yourdomain.com/form/replier-form`

---

## Plesk-Specific Notes

### Passenger Considerations

- Phusion Passenger manages the Node.js process lifecycle — no need for `pm2` or `forever`
- Passenger auto-restarts the app on crash
- The app receives the port via the `PORT` environment variable — `app.js` maps this to `N8N_PORT` automatically
- Passenger may set `NODE_ENV=production` — this is fine

### Persistent Data

n8n stores its database and credentials in `~/.n8n/` by default. On Plesk:

- This is typically `/var/www/vhosts/yourdomain.com/.n8n/`
- **Back up this directory** — it contains your encrypted credentials and workflow data
- If you redeploy, this data persists (it's outside the app directory)

### SSL

- n8n runs behind Plesk's built-in reverse proxy / Passenger
- SSL is handled by Plesk (Let's Encrypt or your own cert)
- Set `N8N_PROTOCOL=https` and `WEBHOOK_URL=https://...` so n8n generates correct URLs

### Logs

- Application logs: Plesk → Logs, or `/var/www/vhosts/yourdomain.com/logs/`
- n8n execution logs: accessible in the n8n UI under Executions

---

## Troubleshooting

| Issue                 | Solution                                                                   |
| --------------------- | -------------------------------------------------------------------------- |
| App won't start       | Check Plesk logs; ensure `N8N_ENCRYPTION_KEY` is set                       |
| Form URL returns 404  | Verify `WEBHOOK_URL` matches your domain; restart app                      |
| Gemini API errors     | Verify API key; check quota at [AI Studio](https://makersuite.google.com/) |
| Threads 401/403       | Token expired — run token refresh workflow or re-do OAuth                  |
| Threads 429           | Rate limited — wait and retry; check daily post count                      |
| Credentials not found | Set up credentials in n8n UI after importing workflows                     |
| Port conflicts        | Plesk Passenger manages ports — don't set `N8N_PORT` manually in Plesk     |

---

## File Structure

```
replier/
├── app.js                          # Plesk Passenger entry point
├── package.json                    # Dependencies & scripts
├── .env.example                    # Environment variable template
├── .gitignore                      # Git ignores
├── scripts/
│   └── setup-check.js              # Validates env configuration
├── workflows/
│   ├── replier-main.json           # Main n8n workflow (form → AI → post)
│   └── token-refresh.json          # Scheduled token refresh workflow
├── ARCHITECTURE.md                 # Full system architecture
├── SETUP.md                        # This file
└── README.md                       # Project overview
```
