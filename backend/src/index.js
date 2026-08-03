"use strict";
/**
 * @author Darleine Abellard
 * Bobyard FDE/Full Stack Engineer Challenge
 *
 * Backend API for the comments feature
 *
 * This API supports the following endpoints:
 *  GET /comments
 *  POST /comments
 *  PATCH /comments/:id
 *  DELETE /comments/:id
 */

const express = require("express");
const cors = require("cors");
const { getDb } = require("./db");
const { ERROR } = require("sqlite3");

const CLIENT_ERR_CODE = 400;
const SERVER_ERR_CODE = 500;
const CREATED_CODE = 201;
const SERVER_ERROR = "Server error... Please try again later.";
const DEBUG = true;

const app = express();
app.use(cors());
app.use(express.json());

/********************************* ENDPOINTS **********************************/

/**
 * Returns an array of all comments
 * Sends a 500 error if something's wrong server side
 */
app.get("/comments", async (req, res, next) => {
  try {
    const all_comments = await db.all("SELECT * FROM comments");
    res.json(all_comments);
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Adds a new comment from the "Admin" user, with the current server time
 * and returns the newly added comment if successful
 * Send a 400 error if comment text is missing
 * Send a 500 error if something's wrong server side
 */
app.post("/comments", async (req, res, next) => {
  const { text, parent } = req.body;
  if (!text) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("text is required to add a comment"));
  }
  try {
    const result = await db.run(
      "INSERT INTO comments (author, text, date, likes, image, parent) VALUES (?, ?, ?, ?, ?, ?)",
      "Admin",
      text,
      new Date().toISOString(),
      0,
      "",
      parent,
    );
    const newComment = await db.get(
      "SELECT * FROM comments WHERE id = ?",
      result.lastID,
    );
    res.status(CREATED_CODE);
    res.json(newComment);
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Edit text of existing comment and returns updated comment if successful
 * Sends a 400 error if the comment text is missing or id doesn't exist
 * Send a 500 error if something's wrong server side
 */
app.patch("/comments/:id", async (req, res, next) => {
  const { text } = req.body;
  if (!text) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("text is required to edit a comment"));
  }
  try {
    const existing = await db.get(
      "SELECT * FROM comments WHERE id = ?",
      req.params.id,
    );
    if (!existing) {
      res.status(CLIENT_ERR_CODE);
      return next(Error("No comment found with that id"));
    }
    await db.run(
      "UPDATE comments SET text = ? WHERE id = ?",
      text,
      req.params.id,
    );
    const updatedComment = await db.get(
      "SELECT * from comments WHERE id = ?",
      req.params.id,
    );
    res.json(updatedComment);
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Delete existing comment and returns a confirmation message
 * with deleted comment if successful
 * Sends a 400 error if the id doesn't exist
 * Sends a 500 error if something's wrong server side
 */
app.delete("/comments/:id", async (req, res, next) => {
  try {
    const existing = await db.get(
      "SELECT * FROM comments WHERE id = ?",
      req.params.id,
    );
    if (!existing) {
      res.status(CLIENT_ERR_CODE);
      return next(Error("No comment found with that id"));
    }
    await db.run("DELETE FROM comments WHERE id = ?", req.params.id);
    res.json({ message: "Comment deleted", deletedComment: existing });
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Error handling middleware function
 */
function errorHandler(err, req, res, next) {
  res.type("text");
  if (DEBUG) {
    console.error(err);
    res.send(err.message);
  } else {
    res.send(SERVER_ERROR);
  }
}

app.use(errorHandler);

let db;

async function startServer() {
  db = await getDb();
  console.log("Connected to database.");

  const PORT = process.env.PORT || 8080;
  app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}...`);
    console.log(`URL: http://localhost:${PORT}`);
  });
}

startServer();
