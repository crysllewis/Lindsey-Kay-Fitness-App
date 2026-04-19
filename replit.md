# Lindsey Kay Fitness Scheduler

## Overview

A fitness class scheduling application for trainers and clients. Trainers create client accounts with a Session Type (2X or 3X per week), set their weekly availability (max 5 clients per hour slot), and assign scheduled days/times. Clients can cancel and reschedule within the same Sunday–Saturday week (auto-approved) and can browse and book with any trainer — their assigned trainer is their default/home coach but does not restrict where they train. Features a bold, dark aesthetic with hot pink (#f300d5) accents on deep black (#0d0207).

**Design System Reference**: https://lindsey-kay-fitness.replit.app/design-system

Built as a React Native/Expo application with cross-platform support (iOS, Android, Web) and an Express backend with in-memory storage.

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
- **Database**: PostgreSQL with Drizzle ORM (schema defined but currently using in-memory storage)
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Storage Abstraction**: `server/storage.ts` provides MemStorage with Maps

### Data Models
- **Users**: Trainers and clients with role-based access, `sessionType` (2 or 3) for clients
- **Availability**: Weekly recurring time slots set by trainers (day of week + hour range + max 5 clients)
- **Sessions**: Individual bookings linking clients to specific trainer time slots, all auto-approved

### Key Workflow Rules
- **Week Definition**: Sunday through Saturday
- **Session Types**: 2X clients = max 2 sessions/week, 3X clients = max 3 sessions/week
- **Client Booking**: Clients cancel + reschedule within same defined week, auto-approved
- **Client Visibility**: Clients can browse and book any trainer's available slots; their assigned trainer is their default/home coach (used for onboarding, recurring schedules, and trainer-initiated edits) but is not a lock. The 2X/3X weekly cap counts combined sessions across all trainers.
- **Trainer Transfer**: Trainers can transfer ALL their clients to another trainer (Profile > Trainer Settings)
- **Slot Capacity**: Max 5 clients per hour slot, checked against approved sessions

### Authentication
- Simple email/password authentication stored in AsyncStorage on client
- User data (including sessionType, trainerId) persisted locally after login
- Role-based navigation (trainers see schedule management, clients see booking interface)

### Project Structure
```
client/           # React Native/Expo frontend
  components/     # Reusable UI components
    CreateClientModal.tsx    # Trainer creates client with 2X/3X toggle + schedule
    EditClientModal.tsx      # Trainer edits client name, email, session type + recurring schedule
    TransferClientsModal.tsx # Trainer transfers all clients to another trainer
    ChangeTrainerModal.tsx   # Client changes their trainer
  screens/        # Screen components
    client/       # Client-specific screens (sessions, browse)
    trainer/      # Trainer-specific screens (schedule, clients, requests)
  navigation/     # Navigation configuration
  context/        # React contexts (AuthContext with sessionType)
  hooks/          # Custom hooks (useTheme, useScreenOptions)
  constants/      # Theme colors, typography, spacing
  lib/            # API client utilities

server/           # Express backend
  routes.ts       # API endpoint definitions
  storage.ts      # In-memory data access layer (MemStorage)
  templates/      # HTML templates for web landing

shared/           # Shared code between client/server
  schema.ts       # Drizzle database schema (users with sessionType field)
```

## API Endpoints

### Auth
- POST `/api/auth/register` - Register user
- POST `/api/auth/login` - Login (returns sessionType, trainerId)
- POST `/api/auth/demo` - Demo login

### Trainer
- GET `/api/trainers` - List all trainers
- GET `/api/trainer/raw-availability/:trainerId` - Raw availability slots
- GET `/api/trainer/schedule/:trainerId` - Schedule with booked clients
- GET `/api/trainer/clients/:trainerId` - Clients with sessionType badge
- POST `/api/trainer/create-client` - Create client with sessionType + scheduled slots
- PATCH `/api/trainer/update-client/:clientId` - Update client name, email, sessionType
- POST `/api/trainer/transfer-clients` - Transfer all clients to another trainer

### Client
- GET `/api/client/sessions/:clientId` - Client sessions
- GET `/api/client/recurring-sessions/:clientId` - Recurring session patterns
- PUT `/api/client/:clientId/recurring-sessions` - Update recurring schedule
- GET `/api/client/week-sessions/:clientId` - Weekly session count vs limit

### Sessions & Availability
- GET `/api/availability?trainerId=X` - Available slots (filtered by trainer for clients)
- POST `/api/availability` - Add availability slot
- DELETE `/api/availability/:id` - Remove availability
- POST `/api/sessions` - Book session (auto-approved, enforces weekly cap)
- PATCH `/api/sessions/:id/status` - Update session status
- DELETE `/api/sessions/:id` - Cancel session

## External Dependencies

### Key Libraries
- **Expo**: Mobile app framework and build tooling
- **React Navigation**: Navigation infrastructure
- **TanStack React Query**: Data fetching and caching
- **React Native Reanimated**: Gesture and animation handling
- **AsyncStorage**: Local storage for auth persistence

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `EXPO_PUBLIC_DOMAIN`: API server domain for client requests
- `REPLIT_DEV_DOMAIN`: Development domain (auto-set by Replit)

### Demo Mode
- POST `/api/auth/demo` with role: "trainer" or "client"
- Demo trainer: "Lindsey Kay" (demo.trainer@lindseykay.fitness)
- Demo client: "Alex Demo" (demo.client@lindseykay.fitness, 3X session type)
