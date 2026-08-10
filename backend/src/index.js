"use strict";
/**
 * @author Darleine Abellard
 *
 * Backend API for the comments feature: session-based auth plus
 * CRUD and realtime streaming for threaded comments.
 *
 * See APIDOC.md for full endpoint documentation.
 */

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { getDb } = require("./db");
const rateLimit = require("express-rate-limit");
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,
  message: "Too many attempts, please try again later.",
});

const CLIENT_ERR_CODE = 400;
const UNAUTHORIZED_CODE = 401;
const FORBIDDEN_CODE = 403;
const SERVER_ERR_CODE = 500;
const CREATED_CODE = 201;
const SERVER_ERROR = "Server error... Please try again later.";
const DEBUG = true;

const SESSION_COOKIE = "sid";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

/******************************** AUTH HELPERS *********************************/

/**
 * Creates a new session for the given user, persists it, and returns the token
 *
 * @param {number} userId id of the user to create a session for
 * @returns {Promise<string>} the session token
 */
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db.run(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)",
    token,
    userId,
    expiresAt,
  );
  return token;
}

/**
 * Looks up the user tied to the request's session cookie, if any.
 * Silently ignores missing/invalid/expired sessions (treated as logged out).
 *
 * @param {import('express').Request} req
 * @returns {Promise<Object|null>} the user row, or null if not logged in
 */
async function getUserFromRequest(req) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return null;

  const user = await db.get(
    `SELECT users.id, users.username FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token = ? AND sessions.expires_at > ?`,
    token,
    new Date().toISOString(),
  );
  return user ?? null;
}

/**
 * Middleware that requires a valid session, attaching the user to req.user.
 * Sends a 401 if the request isn't authenticated.
 */
async function requireAuth(req, res, next) {
  const user = await getUserFromRequest(req);
  if (!user) {
    res.status(UNAUTHORIZED_CODE);
    return next(Error("Not logged in"));
  }
  req.user = user;
  next();
}

function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
  });
}

/********************************* AUTH ENDPOINTS ******************************/

/**
 * Registers a new user and logs them in
 * Sends a 400 error if username/password are missing or username is taken
 */
app.post("/auth/register", authLimiter, async (req, res, next) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("username and password are required"));
  }
  if (password.length < 8) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("password must be at least 8 characters"));
  }
  try {
    const existing = await db.get(
      "SELECT id FROM users WHERE username = ?",
      username,
    );
    if (existing) {
      res.status(CLIENT_ERR_CODE);
      return next(Error("That username is already taken"));
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.run(
      "INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)",
      username,
      passwordHash,
      new Date().toISOString(),
    );
    const token = await createSession(result.lastID);
    setSessionCookie(res, token);
    res.status(CREATED_CODE);
    res.json({ id: result.lastID, username });
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Logs an existing user in
 * Sends a 400 error if the username/password don't match a user
 */
app.post("/auth/login", authLimiter, async (req, res, next) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("username and password are required"));
  }
  try {
    const DUMMY_HASH =
      "$2a$10$CwTycUXWue0Thq9StjUM0uJ8fD9OKB.jP.T7wG1n8YQfKQxVjZ2Xe"; // any valid bcrypt hash, no real password
    const user = await db.get(
      "SELECT * FROM users WHERE username = ?",
      username,
    );
    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.password_hash : DUMMY_HASH,
    );
    if (!user || !passwordMatches) {
      res.status(CLIENT_ERR_CODE);
      return next(Error("Invalid username or password"));
    }
    const token = await createSession(user.id);
    setSessionCookie(res, token);
    res.json({ id: user.id, username: user.username });
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Logs the current user out by destroying their session
 */
app.post("/auth/logout", async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  try {
    if (token) {
      await db.run("DELETE FROM sessions WHERE token = ?", token);
    }
    res.clearCookie(SESSION_COOKIE);
    res.json({ message: "Logged out" });
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Returns the currently logged-in user
 * Sends a 401 error if not logged in
 */
app.get("/auth/me", async (req, res, next) => {
  try {
    const user = await getUserFromRequest(req);
    res.json(user); // returns the user object, or null if not logged in — either way, a normal 200
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Deletes the logged-in user's account. Their comments are kept but
 * anonymized (author becomes "[deleted user]", user_id set to null)
 * so existing threads/replies aren't broken.
 * Sends a 401 error if not logged in
 * Sends a 500 error if something's wrong server side
 */
app.delete("/auth/me", requireAuth, async (req, res, next) => {
  try {
    await db.run("BEGIN");
    await db.run(
      "UPDATE comments SET author = ?, user_id = NULL WHERE user_id = ?",
      "[deleted user]",
      req.user.id,
    );
    await db.run("DELETE FROM sessions WHERE user_id = ?", req.user.id);
    await db.run("DELETE FROM users WHERE id = ?", req.user.id);
    await db.run("COMMIT");

    res.clearCookie(SESSION_COOKIE);
    res.json({ message: "Account deleted" });
  } catch (err) {
    await db.run("ROLLBACK");
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/****************************** REALTIME (SSE) *********************************/

// response objects for currently connected /comments/stream clients
const sseClients = new Set();

/**
 * Sends a comment change event to every connected SSE client
 *
 * @param {"created"|"updated"|"deleted"} type the kind of change
 * @param {Object} comment the affected comment
 */
function broadcastCommentEvent(type, comment) {
  const payload = `data: ${JSON.stringify({ type, comment })}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

/**
 * Opens a persistent SSE connection that streams comment create/update/delete
 * events as they happen, so clients can update live without polling
 */
app.get("/comments/stream", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  sseClients.add(res);
  req.on("close", () => {
    sseClients.delete(res);
  });
});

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
 * Adds a new comment from the logged-in user, with the current server time
 * and returns the newly added comment if successful
 * Sends a 401 error if not logged in
 * Send a 400 error if comment text is missing
 * Send a 500 error if something's wrong server side
 */
app.post("/comments", requireAuth, async (req, res, next) => {
  const { text, parent } = req.body;
  if (!text) {
    res.status(CLIENT_ERR_CODE);
    return next(Error("text is required to add a comment"));
  }
  try {
    const result = await db.run(
      "INSERT INTO comments (author, text, date, likes, image, parent, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      req.user.username,
      text,
      new Date().toISOString(),
      0,
      "",
      parent ?? null,
      req.user.id,
    );
    const newComment = await db.get(
      "SELECT * FROM comments WHERE id = ?",
      result.lastID,
    );
    broadcastCommentEvent("created", newComment);
    res.status(CREATED_CODE);
    res.json(newComment);
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Edit text of existing comment and returns updated comment if successful
 * Sends a 401 error if not logged in
 * Sends a 403 error if the comment belongs to a different user
 * Sends a 400 error if the comment text is missing or id doesn't exist
 * Send a 500 error if something's wrong server side
 */
app.patch("/comments/:id", requireAuth, async (req, res, next) => {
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
    if (existing.user_id !== req.user.id) {
      res.status(FORBIDDEN_CODE);
      return next(Error("You can only edit your own comments"));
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
    broadcastCommentEvent("updated", updatedComment);
    res.json(updatedComment);
  } catch (err) {
    res.status(SERVER_ERR_CODE);
    next(err);
  }
});

/**
 * Delete existing comment and returns a confirmation message
 * with deleted comment if successful
 * Sends a 401 error if not logged in
 * Sends a 403 error if the comment belongs to a different user
 * Sends a 400 error if the id doesn't exist
 * Sends a 500 error if something's wrong server side
 */
app.delete("/comments/:id", requireAuth, async (req, res, next) => {
  try {
    const existing = await db.get(
      "SELECT * FROM comments WHERE id = ?",
      req.params.id,
    );
    if (!existing) {
      res.status(CLIENT_ERR_CODE);
      return next(Error("No comment found with that id"));
    }
    if (existing.user_id !== req.user.id) {
      res.status(FORBIDDEN_CODE);
      return next(Error("You can only delete your own comments"));
    }
    await db.run("DELETE FROM comments WHERE id = ?", req.params.id);
    broadcastCommentEvent("deleted", existing);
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
