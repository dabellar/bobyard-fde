# Threaded Comments App

A full-stack comments platform with authentication, threaded replies, and live updates — built as a solo project to practice designing and securing a small full-stack app end to end.

## Stack

- **Backend:** Node.js, Express, SQLite (JavaScript)
- **Frontend:** React (JavaScript, via Vite)

## What this project shows off

- **Auth from scratch:** session-based login/register (bcrypt password hashing, `httpOnly` session cookies, server-side session table) rather than reaching for a third-party auth provider — so I could show I understand what those providers are actually doing under the hood.
- **Real data modeling, not just CRUD:** threaded replies (self-referencing `parent` column), and anonymized-not-cascaded account deletion so deleting a user doesn't silently break other people's reply threads.
- **Realtime updates:** an SSE (`/comments/stream`) endpoint so comment creates/edits/deletes push to every connected client live, without polling.
- **Ownership & authorization:** every mutating endpoint checks that the requester owns the resource (can't edit/delete someone else's comment, can't delete someone else's account) and returns proper 401/403s rather than trusting the frontend.
- **Security hardening pass:** parameterized queries throughout (no SQL injection), rate-limited auth routes, constant-time login lookups to avoid username-enumeration via timing, minimum password length, request body size limits, and a transactional account-deletion flow (`BEGIN`/`COMMIT`/`ROLLBACK`) so a failure mid-operation can't leave comments anonymized but the account still active, or vice versa.
- **UI details that are easy to skip but add up:** collapsible YouTube-style reply threads, a fixed-viewport layout with an independently scrolling comment list, optimistic UI updates on add/edit/delete, and accessible markup (labeled inputs, `aria-expanded` on toggles, `role="alert"`/`role="status"` on banners).

## Setup & running locally

### Requirements

For development, you will only need [node](https://nodejs.org/en/download/package-manager/current) installed in your environment.

### Backend

```bash
cd backend
npm install
node src/seed.js    # loads the provided comments into a fresh comments.db
npm run dev          # starts the API on http://localhost:8080
```

### Frontend

```bash
cd frontend
npm install
npm run dev          # starts the app, usually on http://localhost:5173
```

### Things to know

#### Resetting the data

Re-run `node src/seed.js` at any time from `backend/` to wipe and reload the original comments.

#### Dev-only defaults

This app is meant to be run and reviewed locally, not deployed, so a couple of things default to dev-friendly settings rather than production-hardened ones:

- `DEBUG` is hardcoded `true` in `errorHandler`, so raw error messages are returned to the client (useful for local testing; would be flipped based on `NODE_ENV` for a real deploy).
- The session cookie doesn't set `secure: true`, since that flag requires HTTPS and would break the cookie on plain `http://localhost`.

Both are one-line changes (see comments in `backend/src/index.js`) if this were ever deployed behind HTTPS.

#### API

See [`APIDOC.md`](backend/APIDOC.md) for full endpoint documentation.

Quick summary:

- `POST /auth/register` — create an account and log in
- `POST /auth/login` — log in
- `POST /auth/logout` — log out
- `GET /auth/me` — get the current session's user (or `null`)
- `DELETE /auth/me` — delete the current account (comments are anonymized, not deleted)
- `GET /comments` — list all comments
- `POST /comments` — add a comment or reply
- `PATCH /comments/:id` — edit a comment's text (owner only)
- `DELETE /comments/:id` — delete a comment (owner only)
- `GET /comments/stream` — SSE stream of live comment events

## With more time

- A real like button — likes are currently a static seeded number with no way to change them. Would add a `comment_likes` join table (comment_id + user_id) so likes are toggleable and enforced one-per-user at the database level, rather than a naive counter.
- A separate `updated_at` timestamp or an `(edited)` tag, tracking edit history without touching the original date
- Profile picture upload (file validation + storage, e.g. `multer` + S3/Cloudinary rather than storing images locally)
- Pagination/virtualization for the comment list instead of loading everything at once
