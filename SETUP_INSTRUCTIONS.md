# FaceSketchForensics - Local Setup Guide

## Prerequisites Installed ✓
- Node.js with npm
- Dependencies installed via `npm install`

## Database Setup Required

This project requires PostgreSQL. You have two options:

### Option 1: Using Neon (Cloud PostgreSQL - Recommended)
1. Sign up at https://neon.tech (free tier available)
2. Create a new project and database
3. Copy the connection string (looks like: `postgresql://user:password@host/dbname`)
4. Update `.env.local` with your DATABASE_URL

### Option 2: Local PostgreSQL
1. Install PostgreSQL from https://www.postgresql.org/download/windows/
2. Create a new database:
   ```
   createdb facesketch
   ```
3. Update `.env.local`:
   ```
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/facesketch
   ```

## Environment Variables (.env.local)

```
DATABASE_URL=postgresql://user:password@host:port/database
SESSION_SECRET=your-random-secret-key-here
PORT=5000
NODE_ENV=development
```

## After Setting Up Database

1. Push database schema:
   ```
   npm run db:push
   ```

2. Start the development server:
   ```
   npm run dev
   ```

3. Access the application at http://localhost:5000

## Project Structure

- **Frontend** (React + TypeScript): `/client/src`
- **Backend** (Express.js): `/server`
- **Database Schema**: `/shared/schema.ts`
- **UI Components**: `/client/src/components/ui` (Shadcn/ui components)

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Run production build
- `npm run check` - Type check
- `npm run db:push` - Apply database migrations

## Features

- User authentication (local + Replit Auth)
- Sketch canvas with drag-and-drop features
- Feature library management
- Sketch saving/loading
- Facial feature dataset management

## Troubleshooting

- **DATABASE_URL error**: Set up a PostgreSQL database and add connection string to `.env.local`
- **Port already in use**: Change PORT in `.env.local` or kill the process on port 5000
- **CORS issues**: Ensure frontend and backend are on the same origin in development
