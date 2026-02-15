/**
 * Replier — Plesk Phusion Passenger Entry Point
 *
 * Phusion Passenger in Plesk expects an `app.js` at the application root.
 * This file bootstraps n8n as a self-hosted instance.
 *
 * Passenger sets the port via the `passenger.port` or `PORT` env var.
 * n8n reads `N8N_PORT` — we bridge the two here.
 */

require('dotenv').config();

// Passenger provides the port the app should listen on
// Map it to N8N_PORT so n8n binds to the correct socket
if (process.env.PORT && !process.env.N8N_PORT) {
	process.env.N8N_PORT = process.env.PORT;
}

// Ensure critical env vars are set
const required = ['N8N_ENCRYPTION_KEY'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
	console.error(`[replier] Missing required env vars: ${missing.join(', ')}`);
	console.error('[replier] Copy .env.example to .env and fill in values.');
	process.exit(1);
}

// Launch n8n
const { start } = require('n8n');

start().catch((error) => {
	console.error('[replier] Failed to start n8n:', error);
	process.exit(1);
});
