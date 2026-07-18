/**
 * @author Darleine Abellard
 * Bobyard FDE/Full Stack Engineer Challenge
 *
 * Main component for the comments app. Displays all comments
 * and lets the admin user add, edit, and delete them.
 */
import {useState, useEffect} from "react";
import {fetchComments, addComment, editComment, deleteComment} from "./api"
import "./App.css"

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


  /************************** EFFECTS ****************************/ 

  /**
   * Fetch comments on load, tracking loading and error state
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
    loadComments();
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
        setComments([...comments, created]);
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
        setComments(comments.map((comment) => (comment.id === updated.id ? updated : comment)));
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
        setComments(comments.filter((comment) => comment.id !== deletedComment.id));
        setDeletedComment(null);
        showStatusMessage("Comment deleted.")
      } catch (err) {
        console.error(err);
        setErrorMessage("Failed to delete comment. Please try again.");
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

    /**************************** RENDER ****************************/

    return (
      // top-level wrapper for the whole app
      <main className="app">
        
        <header className="app-header">
          <h1>Comments</h1>
        </header>

        {errorMessage && (
          <p className="error-message" role="alert">
            {errorMessage}
          </p>
        )}

        {/**
         * brief, self-clearing confirmation
         */}
        {statusMessage && (
          <p className="status-banner" role="status">
            {statusMessage}
          </p>
        )}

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

        {isLoading ? (
        <p className="status-message"> Loading comments...</p>
        ) : loadError ? (
        <p className="error-message" role="alert">{loadError}</p>
        ) : comments.length === 0 ? (
        <p className="status-message">No comments yet.</p>
        ) : (
        <ul className="comment-list" aria-label="Comments">
          {comments.map((comment) => (
            <li key={comment.id}>
              <article className={deletedComment?.id === comment.id 
              ? "comment-card comment-card-pending-delete" 
              : "comment-card"}>
                <aside className="comment-meta">
                  <img src={comment.image || "/placeholder-avatar.jpg"} 
                  alt="" 
                  className="comment-avatar"
                />
                  <span className="comment-author">{comment.author}</span>
                  <span className="comment-date">
                    {new Date(comment.date).toLocaleString()}
                  </span>
                </aside>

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
                  <div id="likes-btn-under">
                    <p className="comment-text">{comment.text}</p>
                    <footer className="comment-footer">
                      <span className="comment-likes"> 👍 {comment.likes}</span>
                      <button className="btn" onClick={() => startEditing(comment)}>
                        Edit
                      </button>
                      <button className="btn btn-danger" onClick={() => setDeletedComment(comment)}>
                        Delete
                      </button>
                    </footer>
                  </div>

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
                </>
              )}
              </article>
            </li>
          ))}
        </ul>
        )}
    </main>
  );


}

export default App;