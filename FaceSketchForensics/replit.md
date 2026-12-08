# Forensic Face Sketch Construction Tool

## Overview

This is a professional forensic application for constructing composite face sketches. The system enables investigators to build accurate sketches using drag-and-drop facial features (eyes, nose, mouth, face shape, hair, mustaches). The application supports saving/loading sketches and managing feature datasets.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript, using Vite as the build tool

**UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling

**State Management**: 
- TanStack Query (React Query) for server state management and API caching
- React hooks for local component state
- No global state management library (Redux, Zustand, etc.)

**Routing**: Wouter for lightweight client-side routing

**Design System**: Material Design-inspired with professional tool enhancements, following design guidelines in `design_guidelines.md`. Custom color palette based on professional blue for authority/trust, with comprehensive light/dark mode support.

**Key UI Patterns**:
- Drag-and-drop interface for feature placement on canvas
- Free movement: Placed features can be repositioned by dragging them around the canvas
- Modal dialogs for uploads and management
- Tabbed interface for organizing workspace sections
- Accordion-based feature library categorization

### Backend Architecture

**Server Framework**: Express.js running on Node.js

**API Pattern**: RESTful endpoints with JSON payloads

**File Upload**: Multer middleware for handling image uploads with 10MB limit, stored locally in `/uploads` directory

**Development Tools**:
- Vite integration in development mode with HMR
- Runtime error overlay for debugging
- Custom logging middleware for API requests

**Key Routes**:
- `/api/auth/*` - Authentication endpoints
- `/api/dataset/*` - Facial feature dataset management
- `/api/sketches/*` - Sketch CRUD operations
- `/uploads/*` - Static file serving for uploaded images

### Database & ORM

**Database**: PostgreSQL (via Neon serverless)

**ORM**: Drizzle ORM with type-safe schema definitions

**Schema Design**:
- `users` - User profiles (integrated with Replit Auth)
- `sessions` - Session storage for authentication
- `datasetImages` - Reference facial feature images, categorized by type (eyes, nose, mouth, face, hair, mustache)
- `sketches` - Saved composite sketches with JSON feature data

**Migration Strategy**: Drizzle Kit for schema migrations (`npm run db:push`)

### Authentication & Authorization

**Authentication Provider**: Replit Auth using OpenID Connect (OIDC), supports Google, Apple, GitHub, and email/password login

**Session Management**: 
- PostgreSQL-backed sessions via `connect-pg-simple`
- 7-day session TTL
- HTTP-only, secure cookies

**Authorization Pattern**: Middleware-based (`isAuthenticated`) protecting all API routes

**User Flow**: Unauthenticated users see landing page and are redirected to `/api/login`, authenticated users access the main workspace

### File Storage

**Strategy**: Local filesystem storage in `/uploads` directory

**File Naming**: UUID-based filenames to prevent collisions

**Access Pattern**: Static file serving via Express middleware at `/uploads/*` route

**Supported Formats**: JPEG, JPG, PNG, GIF images only (validated by Multer filter)

**URL Generation**: Helper function constructs full URLs based on request protocol and host

## External Dependencies

### Third-Party Services

- **Neon Database**: Serverless PostgreSQL hosting with WebSocket connection support
- **Replit Auth**: OpenID Connect authentication provider for user identity
- **Replit Development Tools**: Cartographer (code navigation), dev banner, runtime error modal

### Key NPM Packages

**Frontend**:
- `@tanstack/react-query` - Server state management
- `@radix-ui/*` - Headless UI component primitives
- `wouter` - Lightweight routing
- `react-hook-form` + `@hookform/resolvers` - Form validation with Zod schemas
- `date-fns` - Date manipulation
- `lucide-react` - Icon library
- `cmdk` - Command palette component

**Backend**:
- `express` - Web server framework
- `drizzle-orm` - Type-safe ORM
- `@neondatabase/serverless` - Neon database driver
- `multer` - File upload handling
- `passport` + `openid-client` - Authentication via Replit Auth
- `express-session` + `connect-pg-simple` - Session management
- `memoizee` - Function result caching

**Build Tools**:
- `vite` - Frontend build tool and dev server
- `tsx` - TypeScript execution for server
- `esbuild` - Production server bundling
- `tailwindcss` + `autoprefixer` - CSS processing
- `drizzle-kit` - Database migration tool

## Recent Changes (October 2025)

- **CCTV Scanner Removed**: Removed CCTV upload and facial recognition features to simplify the application and focus on sketch building functionality
- **Social Login Added**: Added Google, Apple, and GitHub login options to the landing page
- **Enhanced Drag & Drop**: Placed features can now be freely repositioned by dragging them around the canvas
- **Dataset Import from GitHub**: Added "Import Samples" feature in Dataset Manager that automatically downloads and imports 70+ facial features from the Third-Eye-Final-Year-Project GitHub repository (https://github.com/imakashsahu/Third-Eye-Final-Year-Project). Categories include eyes, nose, mouth, face shapes, hair, and mustaches.
- **Mustache Category Added**: Added 24 mustache images from the GitHub repository to the Feature Library. Mustaches now appear as a separate category with a Smile icon in the accordion interface.
- **Scrollable Image Sections**: Enhanced Dataset Manager with a 500px max-height scrollable grid area with visual borders.
- **Feature Library Scrolling**: Feature Library now scrolls as one smooth unit without individual category scrollbars. Removed per-category max-height constraints so all categories scroll together seamlessly through the main container.
- **Full Resolution Image Display**: Changed image display from cropped (object-cover) to full resolution (object-contain) across all components. Images now show complete facial features without cropping, preserving all details and edges. Canvas placed features display at natural resolution up to 200px maximum dimensions while maintaining aspect ratio.
- **Resizable Images**: Added comprehensive resize controls for placed features on canvas:
  - Interactive slider control (50% to 300% range) that appears when a feature is selected
  - Mouse wheel support: scroll up/down over any placed feature to quickly resize it
  - Real-time visual feedback showing current size percentage
  - Smooth scaling with 0.1x increments for precise adjustments
- **Individual Feature Delete**: Added ability to delete placed features one at a time:
  - Delete button appears in controls panel when a feature is selected
  - Removes only the selected feature (not all features)
  - Automatically deselects after deletion
- **Recognition System**: Complete sketch recognition and similarity matching system:
  - New "Recognition" tab integrated into Workspace for finding similar sketches
  - Image preprocessing using Sharp (grayscale, histogram, edge detection)
  - Perceptual hashing using imghash library for quick similarity comparison
  - Server-side sketch rendering from JSON features to PNG (800x800 canvas)
  - Similarity scoring combining hash distance (60%) and histogram comparison (40%)
  - Database storage of embeddings (sketch_embeddings table)
  - Search returns top 10 matches with similarity scores (0-100%)
  - Supports only saved sketches (not current canvas)
  - Processing time: ~5-10 seconds per sketch (perceptual hashing is CPU-intensive)
  - Fixed: imghash library uses default export (not named export)
  - Fixed: Path resolution for image files (strip leading slash before path.join)
  - Fixed: User upsert handles email conflicts by updating existing user record

## Recent Changes (December 2025)

- **My Sketches Gallery**: Added a new "My Sketches" tab in the workspace that displays a visual gallery of all saved sketches:
  - Card-based gallery view with visual previews of each sketch
  - Shows sketch name and creation date
  - "Open" button loads sketch into the Sketch Builder
  - Delete functionality with confirmation dialog
  - Empty state when no sketches exist
  - Located as second tab after "Sketch Builder"

## Recent Changes (January 2026)

- **Photo Upload Recognition**: Enhanced Recognition tab with photo comparison feature:
  - Upload photos from your system to compare against saved sketches
  - Tabbed interface: "Upload Photo" and "Compare Sketches" tabs
  - Drag-and-drop or click-to-upload photo selection
  - Photo preview with file size and remove option
  - Uses perceptual hashing and image preprocessing for similarity detection
  - Shows match accuracy percentage for each sketch (0-100%)
  - Results sorted by similarity with High/Good/Moderate/Low match indicators
  - Memory-based file processing (photos not stored on disk)
  - API endpoint: `/api/recognition/compare-photo`
- **Profile Editing**: Added profile settings to allow users to update their information:
  - Accessible from the user dropdown menu in the workspace header
  - Edit first name, last name, and username
  - Email editing for local accounts only (disabled for OAuth/social login)
  - Username validation: 3-30 characters, letters/numbers/underscores only
  - Unique username and email enforcement with validation
  - API endpoint: `PUT /api/profile`
  - Database: Added `username` and `authProvider` columns to users table
- **Face Detection Validation**: Added AI-powered face detection for uploads:
  - Dataset uploads now require images containing a human face
  - Recognition photo uploads validated before processing
  - Uses @vladmandic/face-api with TensorFlow.js for detection
  - SSD MobileNet v1 model with 50% confidence threshold
  - Invalid images rejected with user-friendly error messages
  - Uploaded files without faces are automatically deleted
- **Sketch Centering**: Loaded sketches now auto-center in the builder:
  - Calculates bounding box of all placed features
  - Centers features at canvas midpoint
  - Coordinates normalized to 800x800 on save, denormalized on load
- **Persistent Login**: Implemented "Remember me" functionality for persistent sessions:
  - Sessions now persist for 30 days by default
  - "Remember me" checkbox on login form (checked by default)
  - Rolling sessions: session expiry refreshes on each request
  - New signups automatically get 30-day persistent sessions
  - Unchecking "Remember me" creates session-only cookies (expires on browser close)
  - Cookie settings: httpOnly, secure in production, sameSite=lax
