# Bobyard Comment Challenge

## Stack

- **Backend:** Node.js, Express, SQLite (JavaScript)
- **Frontend:** React (JavaScript, via Vite)

## Setup & running locally

### Requirements

For development, you will only need [node](https://nodejs.org/en/download/package-manager/current) installed in your environment.

### Backend

```bash
cd backend
npm install
node src/seed.js    # loads the provided comments into a fresh comments.db
npm run dev         # starts the API on http://localhost:8080
```

### Frontend

```bash
cd frontend
npm install
npm run dev         # starts the app, usually on http://localhost:5173
```

### Things to know:

#### Resetting the data

Re-run `node src/seed.js` at any time from `backend/` to wipe and reload the original comments.

#### API

See `backend/API.md` for full endpoint documentation

Quick Summary:

- `GET /comments` - list all comments
- `POST /comments` - add a comment
- `PATCH /comments/:id` - edit a comment's text
- `DELETE /comments/:id` - delete a comment

## With more time

- A separate updated_at timestep or an `(edited)` tag, tracking edit history without touching the original date
