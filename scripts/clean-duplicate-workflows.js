#!/usr/bin/env node
/**
 * Clean duplicate workflows from n8n database - keeps only the most recent workflow
 */

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(process.env.HOME || process.env.USERPROFILE, '.n8n', 'database.sqlite');

async function cleanDuplicateWorkflows() {
	console.log('Loading database from:', DB_PATH);

	const SQL = await initSqlJs();
	const buffer = fs.readFileSync(DB_PATH);
	const db = new SQL.Database(buffer);

	console.log('\n=== Current workflows ===');

	// Get all workflows
	const workflows = db.exec('SELECT id, name, createdAt, updatedAt FROM workflow_entity ORDER BY id DESC');
	
	if (!workflows.length || !workflows[0].values.length) {
		console.log('No workflows found.');
		db.close();
		return;
	}

	const workflowList = workflows[0].values;
	console.log(`Found ${workflowList.length} workflow(s):\n`);
	
	workflowList.forEach((wf, idx) => {
		const [id, name, createdAt, updatedAt] = wf;
		console.log(`${idx === 0 ? '→' : ' '} ID ${id}: ${name}`);
		console.log(`  Created: ${createdAt}, Updated: ${updatedAt}`);
	});

	if (workflowList.length <= 1) {
		console.log('\nOnly one workflow exists. Nothing to clean.');
		db.close();
		return;
	}

	// Keep the most recent (highest ID)
	const keepId = workflowList[0][0];
	const idsToDelete = workflowList.slice(1).map(wf => wf[0]);

	console.log(`\n=== Cleaning ===`);
	console.log(`✓ Keeping workflow ID ${keepId}`);
	console.log(`✗ Deleting ${idsToDelete.length} older workflow(s): ${idsToDelete.join(', ')}`);

	// Delete related data first (foreign key constraints)
	for (const id of idsToDelete) {
		try {
			// Delete shared workflows
			db.run(`DELETE FROM shared_workflow WHERE workflowId = '${id}'`);
			
			// Delete workflow tags
			db.run(`DELETE FROM workflows_tags WHERE workflowId = '${id}'`);
			
			// Delete executions
			db.run(`DELETE FROM execution_entity WHERE workflowId = '${id}'`);
			
			// Delete the workflow itself
			db.run(`DELETE FROM workflow_entity WHERE id = '${id}'`);
			
			console.log(`✓ Deleted workflow ID ${id}`);
		} catch (err) {
			console.error(`✗ Error deleting workflow ID ${id}:`, err.message);
		}
	}

	// Save database
	const data = db.export();
	fs.writeFileSync(DB_PATH, Buffer.from(data));
	db.close();

	console.log('\n✓ Cleanup complete! Only the most recent workflow remains.');
}

cleanDuplicateWorkflows().catch((err) => {
	console.error('Error:', err);
	process.exit(1);
});
