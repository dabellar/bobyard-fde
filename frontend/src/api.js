/**
 * @author Darleine Abellard
 * Bobyard FDE/Full Stack Engineer Challenge
 *
 * Helper functions that are responsible for talking to the backend API.
 */

const API_BASE = "http://localhost:8080";

/**
 * Fetches all comments from the backend
 *
 * @returns {Promise<Array>} array of all comments
 * @throws {Error} if the request fails
 */
export async function fetchComments() {
  const response = await fetch(`${API_BASE}/comments`);
  if (!response.ok) {
    throw new Error("Failed to fetch comments");
  }
  return response.json();
}

/**
 * Adds a comment with new text from "Admin" user, with current time
 * Author and date are set server-side
 *
 * @param {string} text the comment's text
 * @returns {Promise<Object>} the newly created comment
 * @throws {Error} if the request fails
 */
export async function addComment(text, parent) {
  const response = await fetch(`${API_BASE}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  });
  if (!response.ok) {
    throw new Error("Failed to delete comment");
  }
}
