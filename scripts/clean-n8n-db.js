#!/usr/bin/env node
/**
 * Clean n8n database - removes all workflows, executions, credentials, etc.
 * but keeps the user account intact.
 */

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.env.HOME || process.env.USERPROFILE, '.n8n', 'database.sqlite');

async function cleanDatabase() {
	console.log('Loading database from:', DB_PATH);

	const SQL = await initSqlJs();
	const buffer = fs.readFileSync(DB_PATH);
	const db = new SQL.Database(buffer);

	console.log('\n=== Current state ===');

	// Check users
	const users = db.exec('SELECT id, email, firstName, lastName FROM user');
	if (users.length > 0 && users[0].values.length > 0) {
		console.log('Users:', users[0].values);
	}

	// Check workflows
	const workflows = db.exec('SELECT COUNT(*) FROM workflow_entity');
	console.log('Workflows:', workflows[0]?.values[0]?.[0] || 0);

	// Check credentials
	const creds = db.exec('SELECT COUNT(*) FROM credentials_entity');
	console.log('Credentials:', creds[0]?.values[0]?.[0] || 0);

	// Check executions
	const execs = db.exec('SELECT COUNT(*) FROM execution_entity');
	console.log('Executions:', execs[0]?.values[0]?.[0] || 0);

	console.log('\n=== Cleaning database (keeping users) ===');

	// Delete all data except users
	const tables = ['workflow_entity', 'credentials_entity', 'execution_entity', 'execution_data', 'webhook_entity', 'tag_entity', 'workflows_tags', 'shared_workflow', 'shared_credentials', 'settings', 'installed_packages', 'installed_nodes'];

	for (const table of tables) {
		try {
			db.run(`DELETE FROM ${table}`);
			console.log(`✓ Cleared ${table}`);
		} catch (err) {
			console.log(`  (${table} not found or already empty)`);
		}
	}

	// Save database
	const data = db.export();
	fs.writeFileSync(DB_PATH, Buffer.from(data));
	db.close();

	console.log('\n✓ Database cleaned! User account preserved.');
}

cleanDatabase().catch((err) => {
	console.error('Error:', err);
	process.exit(1);
});
