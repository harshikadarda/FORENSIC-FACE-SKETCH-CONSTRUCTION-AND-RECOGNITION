# Design Guidelines: Forensic Face Sketch Construction & Recognition System

## Design Approach

**Selected Framework:** Material Design with Professional Tool Enhancements
**Justification:** This forensic application requires precision, clarity, and efficiency over aesthetic experimentation. Material Design provides robust patterns for complex interactions (drag-drop, multi-panel layouts) while maintaining professional credibility essential for law enforcement/forensic use.

**Reference Inspiration:** Adobe Creative Suite (workspace organization), Linear (clean data presentation), professional forensic software patterns (functional hierarchy)

---

## Core Design Principles

1. **Functional Clarity** - Every UI element serves a clear forensic workflow purpose
2. **Precision First** - Interface supports accurate sketch construction and comparison
3. **Professional Authority** - Visual design conveys trustworthiness and expertise
4. **Workspace Efficiency** - Minimize cognitive load for investigators working extended sessions

---

## Color Palette

### Light Mode
- **Primary:** 210 100% 35% (Professional blue - authority and trust)
- **Primary Variant:** 210 100% 25% (Darker blue for emphasis)
- **Background:** 210 15% 98% (Near-white with slight blue tint)
- **Surface:** 0 0% 100% (Pure white for panels/cards)
- **Border:** 210 15% 88% (Subtle panel separation)
- **Text Primary:** 210 20% 15% (High contrast dark text)
- **Text Secondary:** 210 10% 45% (Muted for labels)
- **Success:** 145 65% 42% (Feature match confirmation)
- **Warning:** 35 95% 55% (Comparison alerts)
- **Error:** 0 75% 50% (Validation errors)

### Dark Mode
- **Primary:** 210 95% 55% (Brighter blue for dark backgrounds)
- **Background:** 210 20% 12% (Deep navy-gray)
- **Surface:** 210 15% 18% (Elevated panels)
- **Border:** 210 10% 28% (Visible separation)
- **Text Primary:** 210 15% 95% (High contrast light)
- **Text Secondary:** 210 10% 70% (Readable muted)

---

## Typography

**Font Stack:** 'Inter', system-ui, -apple-system, sans-serif

**Hierarchy:**
- **Page Titles:** 2.25rem (36px), weight-700, tracking-tight
- **Section Headers:** 1.5rem (24px), weight-600
- **Panel Titles:** 1.125rem (18px), weight-600
- **Body Text:** 0.875rem (14px), weight-400, line-height-1.6
- **Labels:** 0.75rem (12px), weight-500, uppercase, tracking-wide
- **Metadata:** 0.8125rem (13px), weight-400, text-secondary

---

## Layout System

**Spacing Primitives:** Tailwind units of **2, 3, 4, 6, 8, 12, 16**
- Compact spacing (p-2, gap-3): Tool panels, feature lists
- Standard spacing (p-4, gap-4): Cards, form sections
- Generous spacing (p-6, p-8): Main workspace areas
- Section separation (mt-12, mb-16): Major layout divisions

**Grid Structure:**
- **Three-Panel Layout:** Authentication uses single column, main application uses 3-column workspace
- **Feature Library Panel (Left):** 280px fixed width - scrollable facial feature categories
- **Canvas/Workspace (Center):** Flexible width - primary sketch construction area
- **Properties/Results Panel (Right):** 320px fixed width - comparison results and metadata

---

## Component Library

### Authentication Components
- **Login Card:** Centered card (max-w-md), elevated shadow, rounded-xl borders
- **Input Fields:** Outlined style, focus:ring-2, clear labels above fields
- **Primary Action Button:** Full-width, py-3, rounded-lg, primary color background
- **Form Validation:** Inline error messages below fields, error color with icon

### Main Application Components

**Navigation Bar (Top):**
- Height: 64px, border-b with subtle shadow
- Logo/App title (left), User workspace dropdown (center), Profile menu (right)
- Active workspace indicator with badge showing number of saved sketches

**Feature Library Panel:**
- **Category Accordion:** Expandable sections for Eyes, Nose, Mouth, Face Shape, Hair
- **Feature Cards:** 100x100px thumbnails, hover:scale-105 transition, border-2 on selection
- **Drag Handles:** Visible grip icon overlay on hover
- **Search/Filter Bar:** Top of panel, instant filtering by keyword

**Canvas Workspace:**
- **Drop Zone:** Dashed border when empty, magnetic grid alignment for placed features
- **Active Feature Outline:** 2px primary-colored border around selected feature
- **Control Toolbar:** Floating toolbar above canvas with Undo, Clear, Scale, Rotate controls
- **Layer List:** Compact sidebar showing stacked features with reorder handles

**Comparison Results Panel:**
- **Match Cards:** Stacked cards showing matched faces from database
- **Confidence Meter:** Horizontal progress bar (0-100%) with color gradient
- **Metadata Display:** Compact key-value pairs (Case ID, Date, Investigator)
- **Action Buttons:** Secondary outlined buttons for "View Details" and "Export Report"

**Data Visualization:**
- **Comparison Grid:** 2-column grid showing constructed sketch vs matched photo
- **Similarity Heatmap:** Color overlay on matched faces highlighting feature confidence

### Interaction States
- **Hover:** scale-102, opacity-90 for draggable items
- **Active Drag:** opacity-50 on original, shadow-2xl on ghost preview
- **Drop Target:** ring-4 ring-primary ring-opacity-30, bg-primary-50
- **Loading States:** Skeleton screens with shimmer animation for comparison processing

---

## Images

**Application Icon/Logo:** Abstract geometric face outline in primary blue - placed in navbar and login screen

**Feature Dataset Images:**
- **Location:** Feature Library Panel, organized by facial category
- **Format:** PNG/JPG thumbnails at 100x100px minimum
- **Treatment:** Clean white/transparent backgrounds, consistent lighting
- **Quantity:** Minimum 10-15 variations per facial feature category

**Placeholder States:**
- Empty canvas shows subtle wireframe face outline as guide
- Empty comparison panel displays "No matches found" with search icon illustration

**No Hero Section** - This is a utility application, not a marketing site

---

## Animations & Microinteractions

**Use sparingly - only for functional feedback:**
- **Drag-drop:** Smooth 200ms ease-out transitions for feature placement
- **Panel Collapse:** 250ms slide animation for feature library accordion
- **Comparison Loading:** Indeterminate progress indicator during face matching
- **Success States:** Subtle 300ms scale-105 pulse on successful save/match

**Avoid:** Decorative animations, page transitions, unnecessary motion

---

## Accessibility

- All drag-drop features support keyboard navigation (Tab, Enter, Arrow keys)
- Comparison results readable with screen readers (ARIA labels on confidence scores)
- Minimum 4.5:1 contrast ratio for all text
- Focus indicators (ring-2 ring-offset-2) visible on all interactive elements
- Dark mode maintains consistent contrast ratios with adjusted color values

---

## Responsive Considerations

**Minimum Width:** 1280px (desktop-focused professional tool)
**Below 1280px:** Show "Please use desktop browser" message - forensic work requires full workspace
**No mobile version** - maintain professional tool integrity