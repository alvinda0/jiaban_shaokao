const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const MIGRATIONS_DIR = path.join(__dirname, '../migrations');

// Tracking table - akan dibuat otomatis
async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS migrations_history (
      id              SERIAL PRIMARY KEY,
      name            VARCHAR(255) NOT NULL UNIQUE,
      executed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      status          VARCHAR(20) NOT NULL DEFAULT 'completed'
    );
  `);
}

async function runMigrations() {
  try {
    await ensureMigrationsTable();
    
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();

    console.log(`Found ${files.length} migration files`);

    for (const file of files) {
      const result = await pool.query(
        'SELECT * FROM migrations_history WHERE name = $1',
        [file]
      );

      if (result.rows.length > 0) {
        console.log(`✓ ${file} - sudah dijalankan`);
        continue;
      }

      console.log(`Running migration: ${file}`);
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      
      await pool.query(sql);
      
      await pool.query(
        'INSERT INTO migrations_history (name, status) VALUES ($1, $2)',
        [file, 'completed']
      );
      
      console.log(`✓ ${file} - berhasil`);
    }

    console.log('All migrations completed!');
  } catch (error) {
    console.error('Migration error:', error.message);
    process.exit(1);
  }
}

module.exports = { runMigrations };
