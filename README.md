# FaceSketchForensics (inner project folder)

This README documents the `FaceSketchForensics/` subproject — the packaged copy of the prototype containing the same client/server layout used for demos and development.

Purpose
- Provide a self-contained entrypoint for running the demo UI and backend located under this folder.
- Keeps local instructions and environment notes separate from the repository root README.

Layout inside this folder
- `client/` — Vite + React frontend (UI components, pages, examples)
- `server/` — Node server with routes, image preprocessing, sketch rendering, upload/storage
- `shared/` — shared TypeScript types and schemas
- `uploads/` — default location for uploaded images and generated sketches

Quick start (from this folder)

Prereqs: Node 18+, npm (or pnpm/yarn)

Install dependencies:

```bash
npm install
```

Run development servers (recommended):

```bash
# start client
cd client && npm run dev

# in a separate terminal, start server
cd ../server && npm run dev
```

Build production assets (client):

```bash
cd client && npm run build
```

Environment variables
- If the server requires environment variables, create a `.env` or copy `.env.local` where present. Consider adding a `.env.example` with keys for `PORT`, storage paths, and model asset locations.

Notes
- This folder mirrors the top-level project structure. Use the root `README.md` for a high-level overview and this file for project-local commands and notes.
- Model files used by the server (face detection weights, etc.) are under `server/models/` in this folder.

Want me to add a `.env.example` here or wire up npm scripts to run client+server together? Tell me which and I'll implement it.
