# Bobyard Comment Challenge API Documentation

**Author:** Darleine Abellard

**Last Updated:** 07/17/26

_Note: Documentation format adapted from my Full Fit Fashions API docs (CS132)_

The Bobyard Comment Challenge API provides functionality to retrieve, create, edit, and delete comments.

Summary of endpoints:

- GET /comments
- POST /comments
- PATCH /comments/:id
- DELETE /comments/:id

In the current version of this API, all error responses are returned as plain text. Any 500 errors represent a server-side issue and include a generic error message. Any 400-level errors represent an invalid request by a client, and are documented appropriately for any parameterized endpoint.

## _GET /comments_

**Returned Data Format:** JSON

**Description:**
Returns an array of all comments.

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
        "image": ""
    },
    {
        "id": 2,
        "author": "Marry",
        "text": "Node/express or Rust/Axum.",
        "date": "2015-09-01T12:15:00Z",
        "likes": 14,
        "image": ""
    },...
]
```

## _POST /comments_

**Returned Data Format:** JSON

**Description:**
Adds a comment, with new text (from "Admin" user), with the current time

**Supported Parameters**

- POST body parameters:
  - `text` (required)

**Example Request:** `/comments`

- POST body parameters:
  - `text="This is a test comment.`

**Example Response:**

```json
{
  "id": 1,
  "author": "Admin",
  "text": "This is a test comment",
  "date": "2026-07-18T01:42:13.671Z",
  "likes": 0,
  "image": ""
}
```

**Error Handling:**
Returns a 400 error if `text` is missing.

## _PATCH /comments/:id_

**Returned Data Format:** JSON

**Description:**
Edit text of an existing comment

**Supported Parameters**

- /:id (required)
  - The id of the comment to update
- PATCH body parameter:
  - `text` (required)

**Example Request:** `/comments/1`

- PATCH body parameters:
  - `text=This is an edited test comment.`

**Example Response:**

```json
{
  "id": 1,
  "author": "Admin",
  "text": "This is an edited test comment",
  "date": "2026-07-18T01:42:13.671Z",
  "likes": 0,
  "image": ""
}
```

**Error Handling:**
Returns a 400 error if no comment exists with the given id, or if the `text` parameter is missing.

## _DELETE /comments/:id_

**Returned Data Format:** JSON

**Description:**
Deletes an existing comment.

**Supported Parameters**

- /:id (required)
  - The id of the comment to delete

**Example Request:** `/comments/1`

**Example Response:**

```json
{
  "message": "Comment deleted",
  "deletedComment": {
    "id": 1,
    "author": "Admin",
    "text": "This is an edited test comment",
    "date": "2026-07-18T01:42:13.671Z",
    "likes": 0,
    "image": ""
  }
}
```

**Error Handling:**
Returns a 400 error if no comment exists with the given id.
