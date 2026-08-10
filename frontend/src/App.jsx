/**
 * @author Darleine Abellard
 *
 * Main component for the comments app. Displays threaded comments and,
 * for the logged-in user, supports adding, replying to, editing, and
 * deleting their own comments.
 */
import {useState, useEffect, useMemo} from "react";
import {fetchComments, addComment, editComment, deleteComment, login, register, logout, getCurrentUser, subscribeToComments, deleteAccount} from "./api"
import "./App.css"

/**
 * Adds a replies attribute to comment object with list of replies (if any)
 * 
 * @param {Array<Object>} comments flat array of comments from API
 * @returns {Array<Object>} array of root comments with replies attribute
 */
function commentTree(comments) {
  const idLookup = {}
  comments.forEach((comment) => {
    idLookup[comment.id] = {...comment, replies : []};
  });
  const root = [];
  comments.forEach((comment) => {
    if (comment.parent && idLookup[comment.parent]) {
      idLookup[comment.parent].replies.push(idLookup[comment.id]);
    } else {
      root.push(idLookup[comment.id]);
    }
  });
  return root;
}

function App() {
  /*************************** STATE ***************************/

  // current list of comments, loaded from the API
  const [comments, setComments] = useState([]);
  // input for the "add comment" form
  const [newCommentText, setNewCommentText] = useState("");
  // comment's row is showing an inline edit input instead of normal display
  const [editedComment, setEditedComment] = useState(null); // null means nothing is being edited
  // input for whatever comment is currently being edited
  const [editedText, setEditedText] = useState("");
  // the comment currently pending a delete confirmation or null if none
  const [deletedComment, setDeletedComment] = useState(null);
  // true while the initial comments are being fetched
  const [isLoading, setIsLoading] = useState(true);
  // error from the initial load, or null
  const [loadError, setLoadError] = useState(null);
  // holds an error message to display, or null if there's none
  const [errorMessage, setErrorMessage] = useState(null);
  // holds a brief confirmation message after a successful add/edit/delete
  const [statusMessage, setStatusMessage] = useState(null);
  // the comment being replied to
  const [replyTo, setReplyTo] = useState(null);
  // input for reply being added
  const [replyText, setReplyText] = useState("");
  // the logged-in user ({ id, username }), or null if logged out
  const [currentUser, setCurrentUser] = useState(null);
  // whether the auth form is showing "login" or "register"
  const [authView, setAuthView] = useState("login");
  // inputs for the login/register form
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  // error from a failed login/register attempt, or null
  const [authError, setAuthError] = useState(null);
  // ids of comments whose replies are currently expanded
  const [expandedReplies, setExpandedReplies] = useState(new Set());
  // true while showing the "are you sure" prompt for account deletion
  const [confirmingDeleteAccount, setConfirmingDeleteAccount] = useState(false);


  /************************** EFFECTS ****************************/

  /**
   * Fetch comments and the current session's user on load,
   * tracking loading and error state
   */

  useEffect(() => {
    async function loadComments() {
      try {
        const data = await fetchComments();
        setComments(data);
      } catch (err) {
        console.error(err);
        setLoadError("Failed to load comments. Please refresh the page.")
      } finally {
        setIsLoading(false);
      }
    }
    async function loadCurrentUser() {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch (err) {
        console.error(err);
      }
    }
    loadComments()
    loadCurrentUser()

    const source = subscribeToComments(({ type, comment }) => {
      setComments((prev) => {
        if (type === "created") {
          return prev.some((existing) => existing.id === comment.id)
            ? prev
            : [...prev, comment];
        }
        if (type === "updated") {
          return prev.map((existing) =>
            existing.id === comment.id ? comment : existing
          );
        }
        // type === "deleted"
        return prev.filter((existing) => existing.id !== comment.id);
      });
    });
    return () => source.close();
  }, []);

  /************************** HANDLERS ***************************/
  
  /**
   * Handles submission of the "add comment" form
   * 
   * @param {SyntheticEvent} evt the form submit event
   */
  async function handleAddComment(evt) {
    evt.preventDefault();
    setErrorMessage(null);
    try {
      const created = await addComment(newCommentText);
      setComments((prev) =>
        prev.some((existing) => existing.id === created.id)
          ? prev
          : [...prev, created]
      );
      setNewCommentText("");
      showStatusMessage("Comment posted!")
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to add comment. Please try again");
    }
  }

  /**
   * Puts the given comment into edit mode, pre-filling the inline
   * input with its current text
   * 
   * @param {Object} comment the comment to edit
   */
  function startEditing(comment) {
    setEditedComment(comment);
    setEditedText(comment.text);
    setErrorMessage(null);
  }

  /**
   * Cancels editing without saving changes
   */
  function cancelEditing() {
    setEditedComment(null);
    setEditedText("");
  }

  /**
   * Handles submission of the inline edit form for a comment
   * 
   * @param {SyntheticEvent} evt the form submit event
   */
  async function handleSaveEdit(evt) {
    evt.preventDefault();
    setErrorMessage(null);

    try {
      const updated = await editComment(editedComment.id, editedText);
      setComments((prev) =>
        prev.map((comment) => (comment.id === updated.id ? updated : comment))
      );
      setEditedComment(null);
      setEditedText("");
      showStatusMessage("Comment updated.");
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to save changes. Please try again.")
    }
  }

  /**
   * Deletes the currently pending comment, then removes it from the list
   */
  async function handleConfirmDelete() {
    setErrorMessage(null);
    try {
      await deleteComment(deletedComment.id);
      setComments((prev) =>
        prev.filter((comment) => comment.id !== deletedComment.id)
      );
      setDeletedComment(null);
      showStatusMessage("Comment deleted.")
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to delete comment. Please try again.");
    }
  }
  
  /**
   * Handles the submission of the reply form for a comment
   * 
   * @param {SyntheticEvent} evt the form submit event
   * @param {*} parent comment parent id
   * @param {*} comment the reply or new comment
   */
  async function handleReply(evt, parent, comment) {
    evt.preventDefault();
    setErrorMessage(null);
    try {
      const created = await addComment(comment, parent);
      setComments((prev) =>
        prev.some((existing) => existing.id === created.id)
          ? prev
          : [...prev, created]
      );
      setReplyText("");
      setReplyTo(null);
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to reply to comment.")
    }
  }

  /**
   * Shows a brief status message, then clears after a couple seconds
   *
   * @param {string} message the message to show
   */
  function showStatusMessage(message) {
    setStatusMessage(message);
    setTimeout(() => setStatusMessage(null), 3000);
  }

  /**
   * Handles submission of the login/register form, depending on authView
   *
   * @param {SyntheticEvent} evt the form submit event
   */
  async function handleAuthSubmit(evt) {
    evt.preventDefault();
    setAuthError(null);
    try {
      const user = authView === "login"
        ? await login(authUsername, authPassword)
        : await register(authUsername, authPassword);
      setCurrentUser(user);
      setAuthUsername("");
      setAuthPassword("");
    } catch (err) {
      console.error(err);
      setAuthError(err.message || "Something went wrong. Please try again.");
    }
  }

  /**
   * Logs the current user out
   */
  async function handleLogout() {
    try {
      await logout();
      setCurrentUser(null);
    } catch (err) {
      console.error(err);
    }
  }

  /**
   * Toggles whether a comment's replies are shown or collapsed
   *
   * @param {number} commentId
   */
  function toggleReplies(commentId) {
    setExpandedReplies((prev) => {
      const next = new Set(prev);
      next.has(commentId) ? next.delete(commentId) : next.add(commentId);
      return next;
    });
  }

  /**
   * Deletes the current user's account and logs them out
   */
  async function handleDeleteAccount() {
    setErrorMessage(null);
    try {
      await deleteAccount();
      setCurrentUser(null);
      setConfirmingDeleteAccount(false);
      showStatusMessage("Your account has been deleted.");
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to delete account. Please try again.");
    }
  }

  /**
   * Renders a single comment card with edit and delete functionality
   * and also renders nested comments
   * 
   * @param {Object} comment - the comment to render
   * @returns {JSX.Element} the rendered list item comment 
   */
  function renderComment(comment) {
    const isExpanded = expandedReplies.has(comment.id);
    return (
      <li key={comment.id}>
        <article className={deletedComment?.id === comment.id 
          ? "comment-card comment-card-pending-delete" 
          : "comment-card"}>
            <aside className="comment-meta">
              <img src={comment.image || "/placeholder-avatar.jpg"}
                alt=""
                className="comment-avatar"
                loading="lazy"
              />
              <span className="comment-author">{comment.author}</span>
              <span className="comment-date">
                {new Date(comment.date).toLocaleString()}
              </span>
            </aside>

          {/* everything except the meta sidebar lives in one column so it stacks vertically */}
          <div className="comment-content">
            {editedComment?.id === comment.id ? (
              <form className="edit-comment-form" onSubmit={handleSaveEdit}>
                <label htmlFor={`edit-${comment.id}`} className="visually-hidden">
                  Edit comment:
                </label>
                <textarea 
                  id={`edit-${comment.id}`}
                  className="comment-text-edit"
                  value={editedText}
                  onChange={(evt) => setEditedText(evt.target.value)}
                  required
                />
                <footer className="comment-footer">
                  <span className="comment-likes"> {comment.likes}</span>
                  <button type="button" className="btn" onClick={cancelEditing}>
                    Cancel
                  </button>
                  <input type="submit" value="Save" className="btn"/>
                </footer>
              </form>
            ) : (
              <>
              <p className="comment-text">{comment.text}</p>
              {deletedComment?.id === comment.id && (
                <div className="delete-overlay">
                  <p>Delete this comment</p>
                  <div className="delete-overlay-actions">
                    <button className="btn btn-danger" onClick={handleConfirmDelete}>
                      Yes, delete
                    </button>
                    <button className="btn" onClick={() => setDeletedComment(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {replyTo?.id === comment.id && (
                <form className="reply-form" onSubmit={(evt) => handleReply(evt, comment.id, replyText)}>
                  <label htmlFor={`reply-${comment.id}`} className="visually-hidden">
                    Reply to comment:
                  </label>
                  <textarea
                      id={`reply-${comment.id}`}
                      value={replyText}
                      onChange={(evt) => setReplyText(evt.target.value)}
                      required
                  />
                  <div className="reply-form-actions">
                    <button type="submit" className="btn">Post reply</button>
                    <button type="button" className="btn" onClick={() => setReplyTo(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <div className="comment-bottom">
                <footer className="comment-footer">
                  <span className="comment-likes"> 👍 {comment.likes}</span>
                  {currentUser?.id === comment.user_id && (
                    <>
                      <button className="btn" onClick={() => startEditing(comment)}>
                        Edit
                      </button>
                      <button className="btn btn-danger" onClick={() => setDeletedComment(comment)}>
                        Delete
                      </button>
                    </>
                  )}
                  {currentUser && (
                    <button className="btn" onClick={() => setReplyTo(comment)}>
                      Reply
                    </button>
                  )}
                </footer>
                {comment.replies.length > 0 && (
                  <button
                    type="button"
                    className="replies-toggle"
                    onClick={() => toggleReplies(comment.id)}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? "▾" : "▸"} {comment.replies.length} {comment.replies.length === 1 ? "reply" : "replies"}
                  </button>
                )}
              </div>
              </>
            )}
          </div>
        </article>
        {isExpanded && comment.replies.length > 0 && (
          <ul className="replies">
            {comment.replies.map((reply) => renderComment(reply))}
          </ul>
        )}
      </li>
    );
  }

  /**************************** RENDER ****************************/

  const commentTreeData = useMemo(() => commentTree(comments), [comments]);

  return (
    // top-level wrapper for the whole app
    <main className="app">
      
      <header className="app-header">
        <h1>Comments</h1>
        {currentUser ? (
            <div className="auth-status">
              <span>Logged in as {currentUser.username}</span>
              <button className="btn" onClick={handleLogout}>Log out</button>
              <button className="btn btn-danger" onClick={() => setConfirmingDeleteAccount(true)}>
                Delete account
              </button>
              {confirmingDeleteAccount && (
                <div className="delete-overlay">
                  <p>Delete your account? Your comments will stay but show as "[deleted user]".</p>
                  <div className="delete-overlay-actions">
                    <button className="btn btn-danger" onClick={handleDeleteAccount}>
                      Yes, delete my account
                    </button>
                    <button className="btn" onClick={() => setConfirmingDeleteAccount(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
        ) : (
          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <label htmlFor="auth-username" className="visually-hidden">Username</label>
            <input
              id="auth-username"
              type="text"
              placeholder="Username"
              value={authUsername}
              onChange={(evt) => setAuthUsername(evt.target.value)}
              required
            />
            <label htmlFor="auth-password" className="visually-hidden">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="Password"
              value={authPassword}
              onChange={(evt) => setAuthPassword(evt.target.value)}
              required
            />
            <input type="submit" value={authView === "login" ? "Log in" : "Register"} className="btn" />
            <button
              type="button"
              className="btn"
              onClick={() => {
                setAuthView(authView === "login" ? "register" : "login");
                setAuthError(null);
              }}
            >
              {authView === "login" ? "Need an account?" : "Have an account?"}
            </button>
            {authError && (
              <p className="error-message" role="alert">{authError}</p>
            )}
          </form>
        )}
      </header>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
      
      {statusMessage && (
        <p className="status-banner" role="status">
          {statusMessage}
        </p>
      )}

      {currentUser ? (
        <form className="add-comment-form" onSubmit={handleAddComment}>
          <label htmlFor="new-comment">
            Add a comment:
          </label>
          <div>
            <textarea
            id="new-comment"
            value={newCommentText}
            onChange={(evt) => setNewCommentText(evt.target.value)} required
            />
            <input type="submit" value="Post" className="btn"/>
          </div>
        </form>
      ) : (
        <p className="status-message">Log in to add a comment.</p>
      )}

      {isLoading ? (
      <p className="status-message"> Loading comments...</p>
      ) : loadError ? (
      <p className="error-message" role="alert">{loadError}</p>
      ) : comments.length === 0 ? (
      <p className="status-message">No comments yet.</p>
      ) : (
      <ul className="comment-list" aria-label="Comments">
        {commentTreeData.map((comment) =>
          renderComment(comment)
        )}
      </ul>
      )}
    </main>
  );
}

export default App;