// backend/scripts/export-to-sql.js
require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');

const MONGODB_URI = process.env.MONGODB_URI;

async function exportToSQL() {
  await mongoose.connect(MONGODB_URI);
  console.log('DB connected');

  const collections = ['users', 'issues', 'categories'];
  let sql = '';

  for (const name of collections) {
    const data = await mongoose.connection.db.collection(name).find().toArray();

    // CREATE TABLE
    sql += `\n-- Table: ${name}\n`;
    sql += `CREATE TABLE IF NOT EXISTS ${name} (\n`;
    const keys = Object.keys(data[0] || {});
    keys.forEach((k, i) => {
      let type = 'TEXT';
      if (typeof data[0][k] === 'number') type = 'INT';
      if (typeof data[0][k] === 'boolean') type = 'BOOLEAN';
      if (k === '_id') type = 'VARCHAR(50) PRIMARY KEY';
      sql += `  ${k} ${type}${i < keys.length - 1 ? ',' : ''}\n`;
    });
    sql += `);\n\n`;

    // INSERT INTO
    data.forEach(row => {
      const vals = keys.map(k => {
        let v = row[k];
        if (v === null || v === undefined) return 'NULL';
        if (typeof v === 'object') v = JSON.stringify(v);
        return `'${String(v).replace(/'/g, "''")}'`;
      });
      sql += `INSERT INTO ${name} (${keys.join(', ')}) VALUES (${vals.join(', ')});\n`;
    });
  }

  fs.writeFileSync('database_export.sql', sql);
  console.log('✅ SQL file created: database_export.sql');
  process.exit(0);
}

exportToSQL();