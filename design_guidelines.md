# Lindsey Kay Fitness Scheduler - Design Guidelines

## Brand Identity
**Purpose**: Streamline class scheduling for trainers and empower clients to manage their fitness commitments with zero friction.

**Aesthetic Direction**: Bold/Energetic - High contrast, clean layouts with a vibrant accent color that conveys fitness motivation. Think Nike Training Club meets modern scheduling tools: clear hierarchy, breathing room, and confidence-inspiring simplicity.

**Memorable Element**: Large, tappable time-slot cards with instant visual feedback showing capacity (e.g., "2/4 spots filled"). Color-coded status (available/full/your booking) makes scanning effortless.

## Navigation Architecture
**Auth Required**: Yes - Two user types (Trainers and Clients) with different permissions. Use Apple Sign-In (iOS required) + Google Sign-In. Mock auth flow in prototype using local state.

**Root Navigation**: Tab Bar (3 tabs)

### Trainer Flow:
- Tab 1: **Schedule** - Weekly calendar view of trainer's availability and bookings
- Tab 2: **Clients** - List of all clients with contact info
- Tab 3: **Profile** - Settings, availability management, logout

### Client Flow:
- Tab 1: **My Sessions** - Upcoming booked sessions with cancel option
- Tab 2: **Browse** - Search and book open time slots
- Tab 3: **Profile** - Account settings, logout

## Screen Specifications

### 1. Login/Signup (Stack-Only, Modal)
- Header: None (full-screen branded)
- Content: Logo, SSO buttons (Apple, Google), terms/privacy links
- No tab bar

### 2. Schedule Screen (Trainer) - Tab 1
- Header: Custom transparent, title "My Schedule", right button "+" (add availability)
- Content: Scrollable weekly calendar with day cards showing:
  - Time slots (1-hour increments)
  - Client names in filled slots
  - "Open (X/4)" for available slots
  - Empty state if no availability set
- Safe area: top = headerHeight + Spacing.xl, bottom = tabBarHeight + Spacing.xl
- Floating action: None

### 3. Add Availability Modal (Trainer)
- Native modal sheet
- Header: "Set Availability", left = Cancel, right = Save
- Content: Scrollable form
  - Day selector (checkboxes for days of week)
  - Start time picker
  - End time picker
  - Max clients per slot (default 4, adjustable)
- Submit/Cancel: In header
- Safe area: form padding = Spacing.xl all sides

### 4. Clients Screen (Trainer) - Tab 2
- Header: Default with search bar, title "Clients"
- Content: Searchable list of client cards showing name, avatar, contact button
- Empty state: "No clients yet" illustration
- Safe area: top = Spacing.xl, bottom = tabBarHeight + Spacing.xl

### 5. My Sessions Screen (Client) - Tab 1
- Header: Custom transparent, title "My Sessions"
- Content: Scrollable list of upcoming session cards showing:
  - Date/time
  - Trainer name
  - Cancel button (red text)
  - Empty state if no sessions booked
- Safe area: top = headerHeight + Spacing.xl, bottom = tabBarHeight + Spacing.xl

### 6. Browse Screen (Client) - Tab 2
- Header: Custom transparent with search bar (filter by day/time)
- Content: Scrollable list of available time-slot cards showing:
  - Day/date
  - Time
  - Trainer name
  - Capacity indicator "X/4 spots"
  - Book button
  - Empty state if no availability
- Safe area: top = headerHeight + Spacing.xl, bottom = tabBarHeight + Spacing.xl

### 7. Profile Screen (Both) - Tab 3
- Header: Default, title "Profile"
- Content: Scrollable sections
  - Avatar + name (editable)
  - Account type badge (Trainer/Client)
  - Settings section (notifications, theme)
  - Trainer-only: "Manage Availability" row
  - Log Out button
  - Delete Account (nested: Settings > Account > Delete)
- Safe area: top = Spacing.xl, bottom = tabBarHeight + Spacing.xl

## Color Palette
- **Primary**: #E63946 (Bold red, fitness energy)
- **Primary Variant**: #D62828 (Darker red for pressed states)
- **Background**: #FAFAFA (Off-white, clean)
- **Surface**: #FFFFFF (Card backgrounds)
- **Surface Secondary**: #F5F5F5 (Subtle contrast)
- **Text Primary**: #1A1A1A (Near black)
- **Text Secondary**: #6B6B6B (Readable gray)
- **Success**: #06D6A0 (Teal green for available slots)
- **Error**: #EF476F (Coral red for cancel/warnings)
- **Border**: #E8E8E8 (Subtle dividers)

## Typography
- **Font**: Montserrat (Google Font) for bold, confident headlines; Inter for body text
- **Scale**:
  - Hero: Montserrat Bold, 32px
  - Title: Montserrat SemiBold, 24px
  - Heading: Montserrat SemiBold, 18px
  - Body: Inter Regular, 16px
  - Caption: Inter Regular, 14px

## Visual Design
- Icons: Feather icons from @expo/vector-icons
- Touchable feedback: Scale down to 0.95 on press, no shadows except floating buttons
- Floating buttons: shadowOffset {width: 0, height: 2}, shadowOpacity 0.10, shadowRadius 2
- Time-slot cards: 8px border radius, 16px padding, bold capacity text

## Assets to Generate
1. **icon.png** - App icon with stylized "LKF" monogram + dumbbell accent, red/white color scheme. Used on device home screen.
2. **splash-icon.png** - Same monogram for launch screen.
3. **empty-schedule.png** - Illustration of clean calendar with checkmark. Used in Schedule screen when trainer has no availability set.
4. **empty-sessions.png** - Illustration of person stretching with calendar icon. Used in My Sessions when client has no bookings.
5. **empty-availability.png** - Illustration of open time slots with magnifying glass. Used in Browse when no slots available.
6. **trainer-avatar-1.png** - Professional fitness trainer avatar (preset option).
7. **client-avatar-1.png** - Friendly client avatar (preset option).