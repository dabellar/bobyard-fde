"use strict";
/**
 * @author Darleine Abellard
 *
 * Loads JSON comments into the db (Safe to re-run -- clears existing comments first)
 * To run: node src/seed.js
 */

const fs = require("fs/promises");
const { getDb } = require("./db");

/**
 * Reads comments_threaded.json and inserts each comment into the comments table
 */
async function seed() {
  const db = await getDb();
  const raw = await fs.readFile("./comments_threaded.json", "utf8");
  const { comments } = JSON.parse(raw);
  // clear existing rows
  await db.run("DELETE from comments");

  await db.run("BEGIN");
  try {
    for (const comment of comments) {
      await db.run(
        "INSERT INTO comments (parent, author, text, date, likes, image) VALUES (?, ?, ?, ?, ?, ?)",
        comment.parent,
        comment.author,
        comment.text,
        comment.date,
        comment.likes,
        comment.image,
      );
    }
    await db.run("COMMIT");
  } catch (err) {
    await db.run("ROLLBACK");
    throw err;
  }
  console.log(`Seeded ${comments.length} comments`);
  await db.close();
}

seed();
