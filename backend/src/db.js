"use strict";
/**
 * @author Darleine Abellard
 *
 * Creates the db the API is built on
 */

const { open } = require("sqlite");
const sqlite3 = require("sqlite3");

/**
 * Opens or creates the SQLite db file and
 * ensures the comments table exists
 *
 * @returns {Promise<Database>} an open database connection
 */
async function getDb() {
  const db = await open({
    filename: "./comments.db",
    driver: sqlite3.Database,
  });

  await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    `);

  await db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id),
            expires_at TEXT NOT NULL
        )
    `);

  await db.exec(`
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY,
            author TEXT not NULL,
            text TEXT not NULL,
            date TEXT not NULL,
            likes INTEGER not NULL DEFAULT 0,
            image TEXT,
            parent INTEGER,
            user_id INTEGER REFERENCES users(id)
        )
    `);

  await db.run(
    "DELETE FROM sessions WHERE expires_at <= ?",
    new Date().toISOString(),
  );

  return db;
}

module.exports = { getDb };
