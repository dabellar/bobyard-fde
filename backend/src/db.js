"use strict";
/**
 * @author Darleine Abellard
 * Bobyard FDE/Full Stack Engineer Challenge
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
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY,
            author TEXT not NULL,
            text TEXT not NULL,
            date TEXT not NULL,
            likes INTEGER not NULL DEFAULT 0,
            image TEXT, 
            parent INTEGER NOT NULL
        )
    `);

  return db;
}

module.exports = { getDb };
