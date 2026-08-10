/**
 * @author Darleine Abellard
 *
 * Helper functions that are responsible for talking to the backend API.
 */

const API_BASE = "http://localhost:8080";

/**
 * Registers a new user and logs them in
 *
 * @param {string} username the desired username
 * @param {string} password the desired password
 * @returns {Promise<Object>} the newly created user ({ id, username })
 * @throws {Error} if the request fails (e.g. username already taken)
 */
export async function register(username, password) {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
}

/**
 * Permanently deletes the current user's account. Their existing
 * comments are kept but anonymized, not removed.
 *
 * @throws {Error} if the request fails
 */
export async function deleteAccount() {
  const response = await fetch(`${API_BASE}/auth/me`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to delete account");
  }
}

/**
 * Logs an existing user in
 *
 * @param {string} username
 * @param {string} password
 * @returns {Promise<Object>} the logged-in user ({ id, username })
 * @throws {Error} if the credentials are invalid
 */
export async function login(username, password) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
}

/**
 * Logs the current user out
 *
 * @throws {Error} if the request fails
 */
export async function logout() {
  const response = await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to log out");
  }
}

/**
 * Fetches the currently logged-in user, if any
 *
 * @returns {Promise<Object|null>} the current user, or null if not logged in
 * @throws {Error} if the request fails for a reason other than being logged out
 */
export async function getCurrentUser() {
  const response = await fetch(`${API_BASE}/auth/me`, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch current user");
  }
  return response.json(); // resolves to the user object, or null
}

/**
 * Fetches all comments from the backend
 *
 * @returns {Promise<Array>} array of all comments
 * @throws {Error} if the request fails
 */
export async function fetchComments() {
  const response = await fetch(`${API_BASE}/comments`, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch comments");
  }
  return response.json();
}

/**
 * Adds a comment or reply from the logged-in user, with the current time.
 * Author and date are set server-side
 *
 * @param {string} text the comment's text
 * @param {number} [parent] id of the comment being replied to, if any
 * @returns {Promise<Object>} the newly created comment
 * @throws {Error} if the request fails
 */
export async function addComment(text, parent) {
  const response = await fetch(`${API_BASE}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ text, parent }),
  });
  if (!response.ok) {
    throw new Error("Failed to add comment");
  }
  return response.json();
}

/**
 * Edits text of existing comments
 *
 * @param {number} id id of the comment to edit
 * @param {string} text the new text
 * @returns {Promise<Object>} the updated comment
 * @throws {Error} if the request fails
 */
export async function editComment(id, text) {
  const response = await fetch(`${API_BASE}/comments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new Error("Failed to edit comment");
  }
  return response.json();
}

/**
 * Deletes an existing comment
 *
 * @param {number} id id of the comment to delete
 * @throws {Error} if the request fails
 */
export async function deleteComment(id) {
  const response = await fetch(`${API_BASE}/comments/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to delete comment");
  }
}

/**
 * Opens a live connection to the backend and invokes onEvent for every
 * comment create/update/delete event pushed by the server.
 *
 * @param {(event: {type: "created"|"updated"|"deleted", comment: Object}) => void} onEvent
 * @returns {EventSource} the underlying connection; call .close() to stop listening
 */
export function subscribeToComments(onEvent) {
  const source = new EventSource(`${API_BASE}/comments/stream`, {
    withCredentials: true,
  });
  source.onmessage = (msg) => {
    onEvent(JSON.parse(msg.data));
  };
  return source;
}
