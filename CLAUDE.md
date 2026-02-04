# Find Your Seat

A web application for creating event seating charts with a guest-facing day-of lookup interface.

## Tech Stack

- **Frontend:** React 18 + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **State Management:** Zustand (with undo/redo middleware)
- **Drag & Drop:** @dnd-kit/core
- **Canvas/Zoom:** react-zoom-pan-pinch
- **Virtualization:** @tanstack/react-virtual (for large guest lists)
- **Backend:** Firebase (Firestore, Auth, Storage, Hosting)
- **Spreadsheet Parsing:** SheetJS (xlsx)
- **QR Generation:** qrcode.react
- **Fuzzy Search:** Fuse.js

## Project Structure

```
/src
  /components
    /admin
      /dashboard      # Event list, create event
      /wizard         # Step-by-step setup wizard
      /designer       # Canvas, toolbar, zoom controls
      /assignment     # Guest sidebar, drag-to-assign
    /guest
      /search         # Name lookup interface
      /map            # Seating map with zoom animation
    /shared           # Button, Input, Modal, Spinner, etc.
    /canvas
      /Table          # Table shapes with seat circles
      /Landmark       # Fixed-size landmark icons
      /Seat           # Individual seat with name display
  /hooks
    useAuth.ts        # Firebase auth state
    useEvent.ts       # Event CRUD operations
    useUndo.ts        # Undo/redo history
    useAutoSave.ts    # Continuous save to Firestore
    useZoomAnimation.ts
  /services
    firebase.ts       # Firebase initialization
    auth.ts           # Auth methods
    events.ts         # Event Firestore operations
    guests.ts         # Guest Firestore operations
    tables.ts         # Table Firestore operations
    landmarks.ts      # Landmark Firestore operations
    storage.ts        # File uploads
  /stores
    eventStore.ts     # Current event state
    canvasStore.ts    # Canvas zoom, pan, selection
    undoStore.ts      # Undo/redo stack
  /types
    event.ts
    table.ts
    guest.ts
    landmark.ts
  /utils
    fuzzy-search.ts   # Fuse.js configuration
    csv-template.ts   # Template generation
    csv-parser.ts     # Spreadsheet parsing
    date-format.ts    # US date formatting
    name-parser.ts    # Smart name matching
  /pages
    Landing.tsx       # Marketing page
    Login.tsx
    Signup.tsx
    Dashboard.tsx
    EventWizard.tsx
    Designer.tsx
    Assignment.tsx
    GuestSearch.tsx   # /e/:eventId
    GuestMap.tsx      # /e/:eventId/map
/public
  /icons              # Landmark SVG icons
/docs
  PRD.md
```

## Firebase Structure

```
/events/{eventId}
  - name: string
  - date: timestamp
  - adminId: string
  - seatAssignmentMode: 'exact' | 'table-only'
  - settings: { backgroundColor, primaryColor, accentColor, gridSize, showWelcomePage }
  - contactInfo: { name, phone, email? }
  - qrCodeUrl: string
  - createdAt, updatedAt: timestamp

/events/{eventId}/tables/{tableId}
  - name, shape, seatCount, position: {x, y}, rotation: 0|90|180|270

/events/{eventId}/guests/{guestId}
  - firstName, lastName, fullName, groupName?, tableId?, seatNumber?

/events/{eventId}/landmarks/{landmarkId}
  - type, label?, position: {x, y}, rotation: 0|90|180|270
```

## Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Admin can only access their own events
    match /events/{eventId} {
      allow read: if true; // Guests need read access
      allow write: if request.auth != null
                   && request.auth.uid == resource.data.adminId;
      allow create: if request.auth != null;

      // Subcollections inherit event access
      match /{subcollection}/{docId} {
        allow read: if true;
        allow write: if request.auth != null
                     && get(/databases/$(database)/documents/events/$(eventId)).data.adminId == request.auth.uid;
      }
    }
  }
}
```

## Key Conventions

- TypeScript strict mode enabled
- Functional components with hooks only
- Firebase SDK v9+ modular imports
- Tailwind for all styling (no CSS modules)
- Component files: PascalCase (e.g., `TableEditor.tsx`)
- Utility files: kebab-case (e.g., `fuzzy-search.ts`)
- One component per file
- Co-locate tests with components (`Component.test.tsx`)
- US date format: MM/DD/YYYY
- Default theme: Modern blue/white

## Commands

```bash
npm run dev       # Start dev server (localhost:5173)
npm run build     # Production build
npm run preview   # Preview production build
npm run lint      # Run ESLint
npm run test      # Run tests
firebase deploy   # Deploy to Firebase Hosting
```

## Environment Variables

Create `.env.local`:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

## Routes

**Public:**
- `/` - Marketing landing page
- `/login` - Admin login
- `/signup` - Admin signup
- `/e/:eventId` - Guest lookup (optional welcome → search)
- `/e/:eventId/map` - Guest map view

**Protected (Admin):**
- `/dashboard` - Event list
- `/event/:eventId/wizard` - Setup wizard
- `/event/:eventId/design` - Seating chart designer
- `/event/:eventId/assign` - Seat assignment
- `/event/:eventId/share` - QR code display

## Implementation Notes

### Canvas & Tables
- Canvas auto-expands (no fixed bounds)
- Grid snapping: configurable (default 20px), toggle visibility
- Tables: simple shapes (round/square/rectangular) with seat circles
- Seat circles positioned around table edge, contain guest name text
- Rotation: 90° increments only
- Selection: single-click select, no multi-select

### Zoom Controls
- Admin: scroll wheel + buttons (+/-) + fit-to-view
- Guest: pinch-to-zoom + pan/swipe

### Guest List
- Use @tanstack/react-virtual for lists > 100 guests
- Template columns: First Name, Last Name, Group Name
- Parse with SheetJS, validate duplicates (warn but allow)

### Fuzzy Search (Guest View)
```typescript
// Fuse.js config
const fuse = new Fuse(guests, {
  keys: ['fullName', 'lastName'],
  threshold: 0.3,
  ignoreLocation: true,
  useExtendedSearch: true,
});
```

### Smart Name Matching
1. Exact match (case-insensitive)
2. Fuzzy match with Fuse.js
3. Last name only fallback
4. Normalize accents: é → e, ñ → n

### Zoom Animation (Guest View)
```typescript
// react-zoom-pan-pinch
const zoomToSeat = (seatPosition: {x: number, y: number}) => {
  transformWrapper.setTransform(
    -seatPosition.x + viewportWidth / 2,
    -seatPosition.y + viewportHeight / 2,
    2.5, // zoom level
    1500, // animation duration ms
    'easeInOutCubic'
  );
};
```

### Auto-Save
- Debounce: 500ms after last change
- Save entire event state to Firestore
- No optimistic updates (wait for confirmation)

### Undo/Redo
- Zustand middleware for history stack
- Track: table positions, guest assignments, landmark positions
- Keyboard: Ctrl+Z / Ctrl+Y (Cmd on Mac)

### Auto-Assign Algorithm
```typescript
// Keep groups together
const autoAssign = (guests: Guest[], tables: Table[]) => {
  const groups = groupBy(guests, 'groupName');
  const sortedGroups = sortBy(groups, g => -g.length); // largest first

  for (const group of sortedGroups) {
    const availableTable = tables.find(t =>
      t.seatCount - getAssignedCount(t) >= group.length
    );
    if (availableTable) {
      assignGroupToTable(group, availableTable);
    }
  }
  // Assign remaining ungrouped guests
};
```

### Keyboard Shortcuts (Admin Designer)
| Key | Action |
|-----|--------|
| Delete / Backspace | Delete selected |
| Ctrl+Z / Cmd+Z | Undo |
| Ctrl+Y / Cmd+Shift+Z | Redo |
| Arrow keys | Nudge selected (grid increment) |
| Ctrl+A / Cmd+A | Select all tables |

### Landmarks
Fixed-size icons, comprehensive set:
- door, entrance, exit, stage, dance_floor, bar
- bathroom, dj_booth, photo_booth, gift_table, food_station, pillar
- custom (text label only)

### Limits
- 10 events per admin
- 1000 guests per event
- 1-20 seats per table

### Mobile Detection
```typescript
const isMobile = window.matchMedia('(max-width: 1023px)').matches;
// Show "desktop required" message for admin routes
```

### Date Formatting
```typescript
// US format throughout
const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric'
  });
```
