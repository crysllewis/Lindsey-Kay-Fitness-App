# Lindsey Kay Fitness Scheduler

## Overview

A fitness class scheduling application for trainers and clients. Trainers can set their weekly availability and manage client bookings, while clients can browse available time slots and book sessions. The app features a bold, dark aesthetic with hot pink accents following the Lindsey Kay brand identity.

**Design System Reference**: https://lindsey-kay-fitness.replit.app/design-system

Built as a React Native/Expo application with cross-platform support (iOS, Android, Web) and an Express backend with PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React Native with Expo SDK 54
- **Navigation**: React Navigation with native stack and bottom tab navigators
- **State Management**: TanStack React Query for server state, React Context for auth
- **Styling**: Custom themed components with brand colors defined in `client/constants/theme.ts`
- **Animations**: React Native Reanimated for smooth UI transitions
- **Fonts**: Outfit (body/UI) and Zilla Slab Highlight (headings) via Expo Google Fonts

### Backend Architecture
- **Server**: Express.js running on port 5000
- **API Pattern**: RESTful endpoints under `/api/` prefix
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Storage Abstraction**: `server/storage.ts` provides an interface layer (currently using in-memory storage with PostgreSQL schema ready)

### Data Models
- **Users**: Trainers and clients with role-based access
- **Availability**: Weekly recurring time slots set by trainers (day of week + hour range + max clients)
- **Sessions**: Individual bookings linking clients to specific trainer time slots

### Authentication
- Simple email/password authentication stored in AsyncStorage on client
- User data persisted locally after login
- Role-based navigation (trainers see schedule management, clients see booking interface)

### Project Structure
```
client/           # React Native/Expo frontend
  components/     # Reusable UI components
  screens/        # Screen components (login, profile, trainer/client specific)
  navigation/     # Navigation configuration
  context/        # React contexts (AuthContext)
  hooks/          # Custom hooks (useTheme, useScreenOptions)
  constants/      # Theme colors, typography, spacing
  lib/            # API client utilities

server/           # Express backend
  routes.ts       # API endpoint definitions
  storage.ts      # Data access layer
  templates/      # HTML templates for web landing

shared/           # Shared code between client/server
  schema.ts       # Drizzle database schema and Zod validators
```

## External Dependencies

### Database
- **PostgreSQL**: Primary data store configured via `DATABASE_URL` environment variable
- **Drizzle ORM**: Schema management and type-safe queries
- **Drizzle Kit**: Database migrations (run `npm run db:push` to sync schema)

### Key Libraries
- **Expo**: Mobile app framework and build tooling
- **React Navigation**: Navigation infrastructure
- **TanStack React Query**: Data fetching and caching
- **React Native Reanimated**: Gesture and animation handling
- **AsyncStorage**: Local storage for auth persistence

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (required for production)
- `EXPO_PUBLIC_DOMAIN`: API server domain for client requests
- `REPLIT_DEV_DOMAIN`: Development domain (auto-set by Replit)