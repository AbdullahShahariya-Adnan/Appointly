# 📅 Appointly — Appointment Booking System

A full-stack appointment booking app with user authentication, built with Node.js, Express, SQLite, and vanilla JS.

## Project Structure

```
appointly/
├── server.js
├── package.json
├── appointments.db
│
├── middleware/
│   ├── auth.js
│   └── errorHandler.js
│
├── models/
│   └── appointmentModel.js
│
├── controllers/
│   └── appointmentController.js
│
├── routes/
│   └── appointmentRoutes.js
│
└── public/
    ├── index.html
    ├── login.html
    ├── signup.html
    ├── style.css
    └── js/
        ├── app.js
        └── auth.js
```

Requirements

Node.js 18 or higher
npm 9 or higher
A modern browser (Chrome, Firefox, Safari, Edge)

No database installation needed — SQLite runs as a local file.



## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# 3. Open in browser
# http://localhost:3000/login.html
```

For development with auto-restart:
```bash
npm run dev
```

## API Endpoints
POST   /api/signup
POST   /api/login
POST   /api/logout
GET    /api/me

GET    /api/appointments
POST   /api/appointments
PUT    /api/appointments/:id
DELETE /api/appointments/:id




Troubleshooting
Server won't start — "SESSION_SECRET is not set"
Create a .env file in the project root with a SESSION_SECRET value. See Setup step 2.
Server won't start — "Cannot find module"
Run npm install to install all dependencies before starting the server.
Redirected to login immediately after logging in
This usually means the session cookie isn't being set before the redirect fires. Make sure you're running the latest server.js which calls req.session.save() before responding to the login request.
Port already in use
Another process is using port 3000. Either stop that process, or set a different port in .env:
PORT=3001
Database errors on startup
If appointments.db is corrupted, delete it and restart the server — it will be recreated automatically. Note that all existing data will be lost.
Changes to frontend files not showing in the browser
Express serves the public/ folder as static files. Changes take effect immediately on page reload — no server restart needed. If you still see old content, do a hard refresh (Ctrl+Shift+R / Cmd+Shift+R).
npm run dev command not found
Install nodemon: npm install. It's listed as a dev dependency in package.json and should install automatically.