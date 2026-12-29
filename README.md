# 🎂 Interactive Birthday Surprise Website

A zero-dependency, multi-stage interactive Birthday Surprise Website built with vanilla HTML, CSS, JavaScript, and a lightweight Node.js backend using the built-in `node:sqlite` module.

## ✨ Features

1. **Private Sign-In Gate**
   - Prompts visitors for their **Name**, **Email**, and **Passcode**.
   - Validates the passcode on the backend (`POST /api/login`).
   - Automatically logs successful sign-ins to a local SQLite database (`visitors.db`, excluded from Git via `.gitignore`).
2. **Welcome Screen**
   - Floating circular avatar with glowing pulse rings and party hat accent.
   - Personalized greeting with the visitor's name.
   - Glowing "Open Surprise" button with ripple animation.
   - Built-in Web Audio API birthday melody and sound effects with mute/play toggle.
3. **Interactive Polaroid Moments Gallery**
   - 5 draggable Polaroid photo cards with pushpin/tape accents and handwritten captions.
   - Smooth rotation, boundary constraints, depth layering (bring-to-front on drag), and shuffle layout button.
4. **Friendship Trivia Quiz**
   - 4 customizable friendship questions with animated progress bar and instant right/wrong feedback.
   - Real-time score badge with bounce animation and sound cues.
5. **Celebration & Unrolling Letter**
   - Fullscreen canvas fireworks and confetti simulation.
   - Dynamic score evaluation (*Soulmates*, *Best Friends*, *Good Friends*, or *Time for a Catch-up*).
   - Vintage parchment letter that smoothly unrolls from the top with a wax seal and handwritten typography.
   - Floating "Replay Surprise" button to restart the experience.
6. **Live Personalization Drawer**
   - In-app customizer to update the celebrant's name, avatar URL, sender sign-off, and birthday letter text on the fly.
7. **Private Admin Dashboard (`/admin`)**
   - Clean glassmorphic dashboard showing total logins, unique emails, latest login time, searchable records table, and one-click CSV export.

---

## 📁 Project Structure

```text
birthday/
├── index.html      # Main multi-stage birthday experience
├── style.css       # Styling, animations, glassmorphism & responsive layout
├── app.js          # App state machine, Polaroids, quiz, confetti, audio & customizer
├── server.js       # Zero-dependency Node.js HTTP server + SQLite API
├── admin.html      # Visitor database dashboard (/admin)
├── .gitignore      # Excludes local SQLite database, env files & OS artifacts
└── README.md       # Project documentation
```

> `visitors.db` is created automatically at runtime when you start `server.js` and is ignored by Git so visitor information stays local.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js v22.5+** (required for the built-in `node:sqlite` module; no `npm install` needed).

### Run Locally

```bash
node server.js
```

Then open your browser to:

- **Main Website:** `http://localhost:3000`
- **Admin Dashboard:** `http://localhost:3000/admin`

### Environment Variables (Optional)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port for the HTTP server |
| `SITE_PASSWORD` | `2026` | Primary login passcode accepted by `POST /api/login` |

Example (PowerShell):

```powershell
$env:PORT="8080"
$env:SITE_PASSWORD="my-secret-passcode"
node server.js
```

Example (Bash/macOS/Linux):

```bash
PORT=8080 SITE_PASSWORD=my-secret-passcode node server.js
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/login` | Verifies `{ name, email, passcode }` and logs valid visitors into SQLite |
| `GET` | `/api/visitors` | Returns all logged visitors in reverse chronological order as JSON |

### View Logged Visitors via Terminal

```bash
node -e "const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync('visitors.db'); console.table(db.prepare('SELECT * FROM visitors').all()); db.close();"
```

---

## 🎨 Customization Guide

All editable content constants live at the top of [`app.js`](./app.js):

- **Celebrant Name:** Edit `DEFAULT_NAME`
- **Polaroid Photos & Captions:** Edit the `POLAROIDS` array
- **Quiz Questions & Answers:** Edit the `QUESTIONS` array
- **Birthday Letter:** Edit `LETTER_TITLE`, `LETTER_PARAGRAPHS`, `LETTER_SIGNOFF`, and `LETTER_SENDER`

---

## 🔒 Security & Privacy Notes

- `visitors.db` is ignored via `.gitignore` and should never be committed to a public repository.
- Before deploying publicly, consider updating `server.js` to:
  - Remove hardcoded fallback passcodes in `VALID_PASSWORDS` and rely strictly on `process.env.SITE_PASSWORD`.
  - Add authentication to `/admin` and `/api/visitors`, and avoid storing/returning plaintext passcodes.
  - Restrict static file serving to an explicit allowlist of public files so local files cannot be read via URL traversal.
