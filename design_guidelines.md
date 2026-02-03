# Lindsey Kay Fitness Scheduler - Design Guidelines

## Brand Identity
**Purpose**: Streamline class scheduling for trainers and empower clients to manage their fitness commitments with zero friction.

**Aesthetic Direction**: Bold, Dark & Electric - Deep black backgrounds with vibrant hot pink accents. A premium, high-energy fitness aesthetic that commands attention.

**Memorable Element**: Large, tappable time-slot cards with instant visual feedback showing capacity. Hot pink accents on dark surfaces create an electrifying, premium feel.

## Color Palette

### Primary Colors
- **Deep Black (Background)**: #0d0207
- **Hot Pink (Primary/Accent)**: #f300d5
- **Cream White (Headings)**: #e4d9d7
- **Soft Pink (Body Text)**: #e4d7dd

### Secondary Colors
- **Dark Burgundy**: #1a0a12
- **Dark Burgundy Alt**: #1a0a10

### Transparent Colors
- **Pink 30%**: rgba(243, 0, 213, 0.3)
- **Pink 20%**: rgba(243, 0, 213, 0.2)
- **Pink 10%**: rgba(243, 0, 213, 0.1)

### Semantic Colors
- **Success**: #06D6A0 (Teal green)
- **Error**: #EF476F (Coral red)

## Typography

### Font Families
- **Headlines/Hero**: Zilla Slab Highlight (Bold)
- **Body/UI**: Outfit (Regular, Medium, SemiBold, Bold)

### Scale
- Hero: Zilla Slab Highlight Bold, 48px
- H1 (Page Title): Outfit Bold, 36px
- H2 (Section Title): Outfit SemiBold, 30px
- H3: Outfit SemiBold, 24px
- H4: Outfit SemiBold, 20px
- Body Large: Outfit Regular, 18px
- Body: Outfit Regular, 16px
- Small: Outfit Regular, 14px

### Text Colors
- Headings: #e4d9d7 (Cream White)
- Body text: #e4d7dd (Soft Pink)
- Accent/Links: #f300d5 (Hot Pink)

## Spacing Scale
- xs: 4px
- sm: 8px
- md: 12px
- lg: 16px
- xl: 24px
- 2xl: 32px
- 3xl: 36px
- 4xl: 48px
- 5xl: 64px

## Border Radius
- none: 0px
- xs/md: 6px
- sm/lg: 8px
- md: 16px
- full: 9999px (pills/circles)

## Components

### Buttons
- **Primary Button**: Hot pink background (#f300d5), cream white text, 8px border-radius
- **Outline Button**: Transparent with hot pink border, hot pink text
- **Disabled**: 50% opacity

### Cards
- Background: Dark burgundy (#1a0a12)
- Border: Hot pink 30% transparent border
- Border radius: 8-16px
- Padding: 16-24px

### Form Inputs
- Background: Dark burgundy (#1a0a12)
- Border: Hot pink 30% (subtle glow effect)
- Text: Cream white
- Placeholder: Soft pink at 60% opacity
- Focus: Hot pink border at full opacity

### Status Badges
- Capacity indicators with pink gradient backgrounds
- Success states use teal (#06D6A0)
- Error/Cancel use coral (#EF476F)

## Visual Effects
- Subtle hot pink glow on focused/active elements
- Press feedback: scale to 0.95-0.98
- Tab bar with blur effect on iOS
- Cards have subtle elevation through background color differences

## Navigation Architecture
**Auth Required**: Yes - Two user types (Trainers and Clients)

**Root Navigation**: Tab Bar (3 tabs)

### Trainer Flow:
- Tab 1: **Schedule** - Weekly calendar with bookings
- Tab 2: **Clients** - Client list with contact
- Tab 3: **Profile** - Settings, availability management

### Client Flow:
- Tab 1: **My Sessions** - Upcoming sessions with cancel
- Tab 2: **Browse** - Search and book open slots
- Tab 3: **Profile** - Account settings

## Dark Mode Default
The app uses dark mode as the primary theme to match the bold, premium fitness aesthetic. Light mode follows the same design language but inverted for legibility.
