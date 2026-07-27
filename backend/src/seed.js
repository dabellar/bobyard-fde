"use strict";
/**
 * @author Darleine Abellard
 * Bobyard FDE/Full Stack Engineer Challenge
 *
 * Loads JSON comments into the db (Safe to re-run -- clears existing comments first)
 * To run: node src/seed.js
 */

const fs = require("fs/promises");
const { getDb } = require("./db");

/**
 * Reads given-comments.json and inserts each comment into the comments table
 */
async function seed() {
  const db = await getDb();
  const raw = await fs.readFile("./comments_threaded.json", "utf8");
  const { comments } = JSON.parse(raw);
  // clear existing rows
  await db.run("DELETE from comments");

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
  console.log(`Seeded ${comments.length} comments`);
  await db.close();
}

seed();
