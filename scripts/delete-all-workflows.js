const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');

const dbPath = path.join(os.homedir(), '.n8n', 'database.sqlite');

console.log(`Opening database: ${dbPath}`);
const db = new Database(dbPath);

try {
    // Get count before deletion
    const countBefore = db.prepare('SELECT COUNT(*) as count FROM workflow_entity').get();
    console.log(`Found ${countBefore.count} workflows`);

    if (countBefore.count === 0) {
        console.log('No workflows to delete');
        process.exit(0);
    }

    // Delete all workflows
    db.prepare('DELETE FROM workflow_entity').run();

    // Verify deletion
    const countAfter = db.prepare('SELECT COUNT(*) as count FROM workflow_entity').get();
    console.log(`Deleted all workflows. Remaining: ${countAfter.count}`);

    console.log('✅ All workflows deleted successfully');
} catch (error) {
    console.error('❌ Error deleting workflows:', error.message);
    process.exit(1);
} finally {
    db.close();
}
