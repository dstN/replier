/**
 * Setup Check — validates that all required env vars and Node version are correct
 */

require('dotenv').config();

const MIN_NODE = 18;
const RECOMMENDED_MAX = 22;
const nodeVersion = parseInt(process.version.slice(1), 10);

console.log('\n=== Replier Setup Check ===\n');

// Node version
if (nodeVersion < MIN_NODE) {
	console.error(`✗ Node.js version ${process.version} is too old.`);
	console.error(`  Required: >=18.17.0 (recommended: 20.x LTS)`);
	process.exit(1);
} else if (nodeVersion > RECOMMENDED_MAX) {
	console.log(`⚠ Node.js ${process.version} — works for local dev, but deploy with 20.x LTS on Plesk`);
} else {
	console.log(`✓ Node.js ${process.version}`);
}

// Required env vars
const checks = [
	{ key: 'N8N_ENCRYPTION_KEY', label: 'n8n Encryption Key', required: true },
	{ key: 'WEBHOOK_URL', label: 'Webhook URL (public domain)', required: true },
	{ key: 'N8N_BASIC_AUTH_PASSWORD', label: 'n8n Basic Auth Password', required: true },
	{ key: 'GOOGLE_GEMINI_API_KEY', label: 'Google Gemini API Key', required: true },
	{ key: 'META_APP_ID', label: 'Meta App ID', required: true },
	{ key: 'META_APP_SECRET', label: 'Meta App Secret', required: true },
	{ key: 'THREADS_USER_ID', label: 'Threads User ID', required: true },
	{ key: 'THREADS_ACCESS_TOKEN', label: 'Threads Access Token', required: true },
];

let allGood = true;

for (const check of checks) {
	const val = process.env[check.key];
	if (!val || val.trim() === '') {
		if (check.required) {
			console.error(`✗ ${check.label} (${check.key}) — MISSING`);
			allGood = false;
		} else {
			console.log(`○ ${check.label} (${check.key}) — optional, not set`);
		}
	} else {
		// Mask the value
		const masked = val.slice(0, 4) + '…' + val.slice(-4);
		console.log(`✓ ${check.label} — ${masked}`);
	}
}

console.log('');

if (allGood) {
	console.log('All checks passed. Ready to start.\n');
	console.log('  Local dev:   npm start');
	console.log('  Production:  npm run start:prod');
	console.log('  Import:      npm run import:workflows\n');
} else {
	console.error('Some required values are missing. Fill in .env and re-run: npm run setup\n');
	process.exit(1);
}
