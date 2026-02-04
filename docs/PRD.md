# Find Your Seat - Product Requirements Document

## 1. Product Overview

**Product Name:** Find Your Seat
**Purpose:** A web application for creating and managing event seating charts, with a guest-facing interface for day-of seat lookup.
**Target Users:**
- Primary: Wedding planners, couples, event coordinators (Admin)
- Secondary: Event guests (End User)

---

## 2. User Personas

### Admin (Event Organizer)
- Creates and manages seating charts
- Uses desktop browser (1024px+ required) for all admin work
- Needs intuitive drag-and-drop interface
- Wants smart recommendations for table counts

### Guest (Event Attendee)
- Uses mobile device on day of event
- Scans QR code to access seating chart
- Needs quick, easy name lookup
- Wants to find their seat and locate others

---

## 3. Features

### Part One: Admin View

#### 3.1 Authentication

**Account Management**
- Email/password authentication only (Firebase Auth)
- Email verification required
- Password reset via email link (standard Firebase flow)
- Single admin ownership per event (no collaboration)

**Limits**
- Maximum 10 events per admin account
- Maximum 1000 guests per event

#### 3.2 Dashboard

**Event List**
- Simple list view of all events
- Display event name and date
- Click to enter event editor
- Create new event button
- Delete event (requires typing event name to confirm - hard delete)

#### 3.3 Initial Setup (Step-by-Step Wizard)

**Step 1: Event Details**
- Event name (required)
- Event date (US format: MM/DD/YYYY)
- Seat assignment mode toggle:
  - Exact seats: Guests assigned to specific seat positions
  - Table-only: Guests assigned to table, sit anywhere at that table

**Step 2: Guest List**
- Download CSV template with columns: First Name, Last Name, Group Name
- Upload completed spreadsheet (.csv, .xlsx)
- Validation: Warn on duplicate names but allow (highlight for review)
- Manual guest entry: "Add Guest" button opens form (first name, last name, group)
- Display total guest count
- Virtualized list for performance (supports 500+ guests)

**Step 3: Table Configuration**
- Select table shape: round, square, rectangular
- Set seats per table (1-20 seats, visual scales accordingly)
- Specify quantity of each table type
- Smart recommendation: "You have 120 guests. With 10-seat tables, you need 12 tables."

**Step 4: Table Naming**
- Choose naming scheme:
  - Auto-number (1, 2, 3...)
  - Auto-letter (A, B, C...)
  - Custom naming per table

**Step 5: Contact Information (for guest lookup failures)**
- Contact name (required)
- Contact phone (required)
- Contact email (optional)

**Step 6: Guest Experience Settings**
- QR landing page toggle:
  - Direct to search: Guest scans → immediately sees name input
  - Welcome page first: Show event name, date, then "Find Your Seat" button

#### 3.4 Seating Chart Designer

**Canvas**
- Auto-expanding canvas (infinite workspace)
- Solid background color picker (no image upload)
- Grid toggle (hidden by default, show/hide button)
- Tables snap to invisible grid for alignment

**Zoom & Navigation**
- Mouse scroll wheel to zoom
- Zoom in/out buttons (+/-)
- Fit-to-view button
- Click and drag to pan

**Keyboard Shortcuts**
- Delete/Backspace: Delete selected item
- Ctrl+Z / Cmd+Z: Undo
- Ctrl+Y / Cmd+Shift+Z: Redo
- Arrow keys: Nudge selected item
- Ctrl+A / Cmd+A: Select all tables

**Table Interaction**
- Click table to select (single selection only)
- Drag to reposition
- Rotation: 90° increments only (0°, 90°, 180°, 270°)
- No duplication feature
- Visual: Simple shapes with seat circles around edge
- Seat circles display assigned guest names (blank if empty)

**Landmarks & Decorations**
- Fixed-size icons (not resizable)
- Available types:
  - Door
  - Entrance
  - Exit
  - Stage
  - Dance floor
  - Bar
  - Bathroom
  - DJ booth
  - Photo booth
  - Gift table
  - Food station
  - Pillar
  - Custom text label
- Drag-and-drop positioning
- Rotation: 90° increments

#### 3.5 Seat Assignment

**Guest List Sidebar**
- Full guest list with search/filter
- Virtualized scrolling for large lists
- Visual indicator: assigned (green) vs unassigned (gray)
- Group toggle: organize by family/group name

**Assignment Interaction**
- Drag guest name from sidebar onto seat circle
- Block assignment if table is full ("Table is full" feedback)
- Names appear directly on seat circles
- Empty seats shown as blank circles

**Auto-Assign**
- One-click assignment for all unassigned guests
- Prioritizes keeping same group/family at same table
- Full undo support

**Overview**
- Count of assigned vs unassigned guests
- Warning for unassigned guests before sharing QR

#### 3.6 Export & Sharing

**QR Code**
- Display QR code on screen
- Download as PNG
- Links to: `findyourseat.app/e/{eventId}`

**CSV Export**
- Download seating list with columns: Guest Name, Table, Seat Number

**Preview**
- "Preview Guest View" button opens guest experience in new tab

#### 3.7 Data Persistence

**Auto-Save**
- Continuous auto-save (every change saved to Firebase immediately)
- No manual save button needed
- Full undo/redo history for current session

---

### Part Two: Guest View (Day-of-Event)

#### 3.8 Landing (QR Scan)

**If Welcome Page Enabled:**
- Display event name
- Display event date
- "Find Your Seat" button

**If Direct to Search:**
- Immediately show name search input

#### 3.9 Name Search

**Search Interface**
- Clean, mobile-optimized input field
- "Enter your full name" prompt
- Submit button

**Smart Matching**
- Case-insensitive search
- Handles accented characters (é = e)
- Handles common typos
- Matching priority:
  1. Exact match → proceed to map
  2. Fuzzy match → show "Did you mean: [similar names]?"
  3. Last name fallback → show all guests with matching last name
  4. No match → show contact information

**Not Found State**
- Display configured contact: name, phone, email
- "Please contact [Name] at [Phone] for assistance"

#### 3.10 Seating Map View

**Initial Load**
- Loading spinner while fetching data
- Full seating chart displayed (zoomed out)

**Animated Reveal**
- Smooth 1.5-second pan and zoom to user's table/seat
- User's seat highlighted with distinct color/pulse effect

**Interactive Map**
- Pinch-to-zoom on mobile
- Pan/swipe navigation
- All tables visible with all guest names displayed
- Tap table for enlarged view

**Guest Search**
- Search icon in header
- Search for other guests by name (always enabled)
- Navigate to their seat location

---

## 4. Technical Requirements

### Platform Requirements
- **Admin View:** Desktop only, minimum 1024px width
- **Guest View:** Mobile-first, responsive
- **Browsers:** Chrome, Safari, Firefox, Edge (latest 2 versions)
- **Connection:** Online only (no offline/PWA support)

### Firebase Services
- **Firebase Hosting:** Deploy web application
- **Cloud Firestore:** Store events, tables, guests, landmarks
- **Firebase Storage:** Guest list uploads (spreadsheets)
- **Firebase Authentication:** Email/password only

### Performance
- Guest view loads in < 2 seconds
- Virtualized lists handle 1000+ guests smoothly
- Continuous auto-save with no perceptible lag

### Security
- Firestore rules restrict admin access to own events
- Guest view is read-only, no authentication required
- No PII exposed beyond guest names

---

## 5. Data Models

### Event
```typescript
{
  id: string
  name: string
  date: timestamp
  adminId: string
  seatAssignmentMode: 'exact' | 'table-only'
  settings: {
    backgroundColor: string
    primaryColor: string
    accentColor: string
    gridSize: number
    showWelcomePage: boolean
  }
  contactInfo: {
    name: string
    phone: string
    email?: string
  }
  qrCodeUrl: string
  createdAt: timestamp
  updatedAt: timestamp
}
```

### Table
```typescript
{
  id: string
  eventId: string
  name: string
  shape: 'round' | 'square' | 'rectangular'
  seatCount: number  // 1-20
  position: { x: number, y: number }
  rotation: 0 | 90 | 180 | 270
}
```

### Guest
```typescript
{
  id: string
  eventId: string
  firstName: string
  lastName: string
  fullName: string  // computed: firstName + lastName
  groupName?: string  // for family/group seating
  tableId?: string
  seatNumber?: number  // only used if seatAssignmentMode is 'exact'
}
```

### Landmark
```typescript
{
  id: string
  eventId: string
  type: 'door' | 'entrance' | 'exit' | 'stage' | 'dance_floor' | 'bar' | 'bathroom' | 'dj_booth' | 'photo_booth' | 'gift_table' | 'food_station' | 'pillar' | 'custom'
  label?: string  // for custom type
  position: { x: number, y: number }
  rotation: 0 | 90 | 180 | 270
}
```

---

## 6. User Flows

### Admin: Create Seating Chart
1. Sign up with email/password
2. Verify email
3. Log in
4. Click "Create New Event"
5. Complete setup wizard:
   - Enter event name and date
   - Upload guest list (or add manually)
   - Configure tables
   - Name tables
   - Enter contact info
   - Configure guest experience
6. Design seating chart:
   - Set background color
   - Add landmarks
   - Arrange tables on canvas
7. Assign guests to seats
8. Preview guest experience
9. Share QR code

### Admin: Edit Existing Event
1. Log in
2. Click event from dashboard list
3. Make changes (auto-saved)
4. Preview if needed

### Admin: Delete Event
1. Click delete on event
2. Type event name to confirm
3. Event and all data permanently deleted

### Guest: Find Seat
1. Scan QR code at event
2. (Optional) View welcome page, tap "Find Your Seat"
3. Enter full name
4. If matched: View animated zoom to seat
5. If fuzzy match: Select correct name from suggestions
6. If not found: See contact information
7. Explore map / search for other guests

---

## 7. Visual Design

### Default Theme
- Modern blue/white color scheme
- Clean, minimal aesthetic
- US date format throughout

### Admin Customization (Per Event)
- Primary color picker
- Accent color picker
- Background color picker

### Guest View
- Mobile-optimized typography
- High contrast for readability
- Smooth animations (1.5s zoom)

---

## 8. Non-Functional Requirements

- **Performance:** Guest view loads in < 2 seconds
- **Scalability:** Handle events with 1000 guests
- **Desktop-First Admin:** Optimized for 1024px+ screens
- **Mobile-First Guest:** Optimized for mobile devices
- **Accessibility:** WCAG 2.1 AA compliance
- **Privacy:** No analytics tracking, no guest activity logging
- **Security:** Firestore rules, email verification

---

## 9. Out of Scope (MVP)

- Real-time collaboration between admins
- Social login (Google, Facebook, etc.)
- Offline/PWA support
- Email notifications
- Analytics dashboard
- Guest sharing features
- Background images
- Resizable landmarks
- Multi-select tables
- Table duplication
- Interactive onboarding tour
- RSVP integration
- Meal preference tracking
- Multiple seating chart versions
- Event timeline/schedule
- Photo gallery
