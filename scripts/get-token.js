#!/usr/bin/env node
/**
 * Quick OAuth helper to get a fresh Threads long-lived token.
 *
 * Usage:
 *   node scripts/get-token.js
 *
 * 1. Opens the Threads authorization URL in your browser
 * 2. After you approve, Threads redirects — copy the 'code' from the URL
 * 3. Paste the code here and the script exchanges it for a long-lived token
 */

require('dotenv').config();
const https = require('https');
const { URL } = require('url');
const readline = require('readline');

// Use the THREADS-specific App ID/Secret (different from the Meta/Facebook ones!)
const APP_ID = process.env.THREADS_APP_ID || process.env.META_APP_ID;
const APP_SECRET = process.env.THREADS_APP_SECRET || process.env.META_APP_SECRET;
const REDIRECT_URI = 'https://n8n.yinside.de/callback';

if (!APP_ID || !APP_SECRET) {
	console.error('ERROR: THREADS_APP_ID and THREADS_APP_SECRET must be set in .env');
	process.exit(1);
}

function httpsRequest(url, options = {}) {
	return new Promise((resolve, reject) => {
		const method = options.method || 'GET';
		const parsedUrl = new URL(url);

		const reqOptions = {
			hostname: parsedUrl.hostname,
			path: parsedUrl.pathname + parsedUrl.search,
			method,
			headers: options.headers || {},
		};

		if (options.body) {
			reqOptions.headers['Content-Type'] = 'application/x-www-form-urlencoded';
			reqOptions.headers['Content-Length'] = Buffer.byteLength(options.body);
		}

		const req = https.request(reqOptions, (res) => {
			let data = '';
			res.on('data', (chunk) => (data += chunk));
			res.on('end', () => {
				try {
					resolve(JSON.parse(data));
				} catch {
					resolve(data);
				}
			});
		});
		req.on('error', reject);
		if (options.body) req.write(options.body);
		req.end();
	});
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const authUrl = `https://www.threads.net/oauth/authorize?client_id=${APP_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=threads_basic,threads_content_publish,threads_read_replies,threads_manage_replies,threads_keyword_search&response_type=code`;

console.log('╔══════════════════════════════════════════════════════════╗');
console.log('║           Threads OAuth Token Helper                    ║');
console.log('╚══════════════════════════════════════════════════════════╝');
console.log(`\nUsing Threads App ID: ${APP_ID}`);
console.log(`\n1. Open this URL in your browser:\n`);
console.log(authUrl);
console.log('\n2. Authorize the app');
console.log("3. You'll be redirected to a URL — copy the FULL redirect URL");
console.log("   (it contains ?code=AQBx... — that's what we need)\n");

rl.question('Paste the full redirect URL (or just the code): ', async (input) => {
	let code = input.trim();

	// Extract code from full URL if they pasted the whole thing
	if (code.includes('code=')) {
		const urlMatch = code.match(/[?&]code=([^&#]+)/);
		if (urlMatch) {
			code = urlMatch[1];
		}
	}

	// Strip trailing #_ that Threads appends
	code = code.replace(/#_$/, '');

	if (!code) {
		console.error('No code provided.');
		rl.close();
		process.exit(1);
	}

	console.log('\n✓ Code received');
	console.log('  Exchanging for short-lived token...');

	try {
		// Step 1: Exchange code for short-lived token
		const tokenBody = `client_id=${APP_ID}&client_secret=${APP_SECRET}&grant_type=authorization_code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&code=${code}`;

		const shortLived = await httpsRequest('https://graph.threads.net/oauth/access_token', {
			method: 'POST',
			body: tokenBody,
		});

		if (shortLived.error || shortLived.error_message) {
			throw new Error(`Short-lived token error: ${shortLived.error_message || JSON.stringify(shortLived)}`);
		}

		console.log('  ✓ Short-lived token obtained');
		console.log(`    User ID: ${shortLived.user_id}`);

		// Step 2: Exchange for long-lived token
		console.log('  Exchanging for long-lived token...');
		const longLived = await httpsRequest(`https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=${APP_SECRET}&access_token=${shortLived.access_token}`);

		if (longLived.error) {
			throw new Error(`Long-lived token error: ${JSON.stringify(longLived.error)}`);
		}

		console.log('  ✓ Long-lived token obtained!');
		console.log(`    Expires in: ${longLived.expires_in} seconds (~${Math.round(longLived.expires_in / 86400)} days)`);
		console.log('\n══════════════════════════════════════════════════════════');
		console.log('LONG-LIVED TOKEN:');
		console.log(longLived.access_token);
		console.log('══════════════════════════════════════════════════════════');
		console.log(`\nUser ID: ${shortLived.user_id}`);
		console.log('\nUpdate your .env file:');
		console.log(`  THREADS_ACCESS_TOKEN=${longLived.access_token}`);
		console.log(`  THREADS_USER_ID=${shortLived.user_id}`);

		// Verify token works
		console.log('\nVerifying token...');
		const me = await httpsRequest(`https://graph.threads.net/v1.0/me?fields=id,username&access_token=${longLived.access_token}`);
		if (me.id) {
			console.log(`  ✓ Token verified! Logged in as @${me.username} (ID: ${me.id})`);
		} else {
			console.log('  ⚠ Could not verify token:', JSON.stringify(me));
		}
	} catch (err) {
		console.error('\n✗ Error:', err.message);
	}

	rl.close();
});
