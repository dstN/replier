# replier

Semi-automated Threads reply system powered by n8n, Google Gemini Pro, and the Threads Graph API.

```text
User → n8n Form → Gemini Pro Generation → Optional Human Review → Threads API Post
```

## Quick Start

```bash
npm install
cp .env.example .env    # Fill in your credentials
npm run setup           # Validate configuration
npm start               # Start n8n on localhost:5678
npm run import:workflows  # Import the replier workflows
```

## Documentation

| Document                           | Description                                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Full system architecture, n8n workflow design, prompt engineering, and implementation roadmap |
| [SETUP.md](SETUP.md)               | Setup guide, credentials checklist, local dev instructions, and Plesk deployment steps        |

## Deployment

Designed for **Plesk Phusion Passenger (Node.js)**. See [SETUP.md](SETUP.md) for detailed deployment instructions.

## Project Structure

```
replier/
├── app.js                 # Plesk Passenger entry point (bootstraps n8n)
├── package.json           # Dependencies & scripts
├── .env.example           # Environment variable template
├── scripts/
│   └── setup-check.js     # Validates env configuration
├── workflows/
│   ├── replier-main.json  # Main workflow (form → AI → review → post)
│   └── token-refresh.json # Scheduled token refresh (every 50 days)
├── ARCHITECTURE.md        # System architecture
├── SETUP.md               # Setup & deployment guide
└── README.md              # This file
```
