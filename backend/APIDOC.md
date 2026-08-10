# Threaded Comments App — API Documentation

**Author:** Darleine Abellard

**Last Updated:** 08/10/26

_Note: Documentation format adapted from my Full Fit Fashions API docs (CS132)_

This API provides authentication (register/login/logout/session), and functionality to retrieve, create, edit, and delete threaded comments, plus a live event stream for realtime updates.

Summary of endpoints:

- POST /auth/register
- POST /auth/login
- POST /auth/logout
- GET /auth/me
- DELETE /auth/me
- GET /comments
- POST /comments
- PATCH /comments/:id
- DELETE /comments/:id
- GET /comments/stream

In the current version of this API, all error responses are returned as plain text. Any 500 errors represent a server-side issue and include a generic error message. Any 400-level errors represent an invalid request by a client, and are documented appropriately for any parameterized endpoint.

Endpoints marked **Requires auth** need a valid session cookie (set automatically by `/auth/register` or `/auth/login`). Requests to these endpoints without a valid session return a 401 error.

---

## _POST /auth/register_

**Returned Data Format:** JSON

**Description:**
Creates a new user account and logs the new user in, setting a session cookie.

**Supported Parameters**

- POST body parameters:
  - `username` (required)
  - `password` (required, minimum 8 characters)

**Example Request:** `/auth/register`

- POST body parameters:
  - `username=darleine`
  - `password=hunter22`

**Example Response:**

```json
{
  "id": 4,
  "username": "darleine"
}
```

**Error Handling:**
Returns a 400 error if `username` or `password` is missing, if `password` is under 8 characters, or if the username is already taken.

---

## _POST /auth/login_

**Returned Data Format:** JSON

**Description:**
Logs an existing user in and sets a session cookie.

**Supported Parameters**

- POST body parameters:
  - `username` (required)
  - `password` (required)

**Example Request:** `/auth/login`

- POST body parameters:
  - `username=darleine`
  - `password=hunter22`

**Example Response:**

```json
{
  "id": 4,
  "username": "darleine"
}
```

**Error Handling:**
Returns a 400 error if `username` or `password` is missing, or if the credentials don't match a user. Repeated failed attempts from the same client are rate-limited.

---

## _POST /auth/logout_

**Returned Data Format:** JSON

**Description:**
Logs the current user out by clearing their session.

**Example Request:** `/auth/logout`

**Example Response:**

```json
{
  "message": "Logged out"
}
```

---

## _GET /auth/me_

**Returned Data Format:** JSON

**Description:**
Returns the currently logged-in user based on the session cookie, or `null` if not logged in. Checking this endpoint while logged out is a normal response, not an error — it always returns a 200.

**Example Request:** `/auth/me`

**Example Response (logged in):**

```json
{
  "id": 4,
  "username": "darleine"
}
```

**Example Response (logged out):**

```json
null
```

---

## _DELETE /auth/me_ — Requires auth

**Returned Data Format:** JSON

**Description:**
Permanently deletes the logged-in user's account and clears their session. The user's existing comments are kept but anonymized (`author` becomes `"[deleted user]"`, `user_id` set to `null`) so existing reply threads aren't broken.

**Example Request:** `/auth/me`

**Example Response:**

```json
{
  "message": "Account deleted"
}
```

---

## _GET /comments_

**Returned Data Format:** JSON

**Description:**
Returns an array of all comments, flat (not nested — the client builds the reply tree from each comment's `parent` field).

**Example Request:** `/comments`

**Example Response:**

```json
[
    {
        "id": 1,
        "author": "Smith",
        "text": "C#",
        "date": "2015-09-01T12:10:00Z",
        "likes": 66,
        "image": "",
        "parent": null,
        "user_id": null
    },
    {
        "id": 2,
        "author": "Marry",
        "text": "Node/express or Rust/Axum.",
        "date": "2015-09-01T12:15:00Z",
        "likes": 14,
        "image": "",
        "parent": null,
        "user_id": null
    },...
]
```

`parent` is the id of the comment this is a reply to, or `null` for a top-level comment. `user_id` is `null` for seeded comments (no associated account) or if the original author has since deleted their account.

---

## _POST /comments_ — Requires auth

**Returned Data Format:** JSON

**Description:**
Adds a comment or reply from the logged-in user, with the current server time. Author and date are set server-side based on the session, not the request body.

**Supported Parameters**

- POST body parameters:
  - `text` (required)
  - `parent` (optional) — id of the comment being replied to; omit for a top-level comment

**Example Request:** `/comments`

- POST body parameters:
  - `text="This is a test comment."`
  - `parent=1`

**Example Response:**

```json
{
  "id": 15,
  "author": "darleine",
  "text": "This is a test comment.",
  "date": "2026-08-10T01:42:13.671Z",
  "likes": 0,
  "image": "",
  "parent": 1,
  "user_id": 4
}
```

**Error Handling:**
Returns a 401 error if not logged in. Returns a 400 error if `text` is missing.

---

## _PATCH /comments/:id_ — Requires auth

**Returned Data Format:** JSON

**Description:**
Edits the text of an existing comment. Only the comment's original author can edit it.

**Supported Parameters**

- /:id (required)
  - The id of the comment to update
- PATCH body parameter:
  - `text` (required)

**Example Request:** `/comments/15`

- PATCH body parameters:
  - `text="This is an edited test comment."`

**Example Response:**

```json
{
  "id": 15,
  "author": "darleine",
  "text": "This is an edited test comment.",
  "date": "2026-08-10T01:42:13.671Z",
  "likes": 0,
  "image": "",
  "parent": 1,
  "user_id": 4
}
```

**Error Handling:**
Returns a 401 error if not logged in. Returns a 403 error if the comment belongs to a different user. Returns a 400 error if no comment exists with the given id, or if the `text` parameter is missing.

---

## _DELETE /comments/:id_ — Requires auth

**Returned Data Format:** JSON

**Description:**
Deletes an existing comment. Only the comment's original author can delete it.

**Supported Parameters**

- /:id (required)
  - The id of the comment to delete

**Example Request:** `/comments/15`

**Example Response:**

```json
{
  "message": "Comment deleted",
  "deletedComment": {
    "id": 15,
    "author": "darleine",
    "text": "This is an edited test comment.",
    "date": "2026-08-10T01:42:13.671Z",
    "likes": 0,
    "image": "",
    "parent": 1,
    "user_id": 4
  }
}
```

**Error Handling:**
Returns a 401 error if not logged in. Returns a 403 error if the comment belongs to a different user. Returns a 400 error if no comment exists with the given id.

---

## _GET /comments/stream_

**Returned Data Format:** Server-Sent Events (`text/event-stream`)

**Description:**
Opens a long-lived connection that pushes an event every time a comment is created, edited, or deleted, so clients can update live without polling. Each event's `data` field is a JSON string.

**Example Request:** `/comments/stream`

**Example Event:**

```json
{
  "type": "created",
  "comment": {
    "id": 15,
    "author": "darleine",
    "text": "This is a test comment.",
    "date": "2026-08-10T01:42:13.671Z",
    "likes": 0,
    "image": "",
    "parent": 1,
    "user_id": 4
  }
}
```

`type` is one of `"created"`, `"updated"`, or `"deleted"`.
