# Lindsey Kay Fitness Scheduler — User Workflows

A map of how trainers and clients use the scheduling app, what they're trying to accomplish, and where the experience supports or blocks them. Use this as a reference when designing new features, writing copy, or making UX changes.

---

## App Structure

This is a **two-role** app — every authenticated user is either a **Trainer** or a **Client**, and they see completely different tab navigators.

```
Login / Register (unauthenticated)
  │
  ├── Trainer Tab Navigator
  │     ├── Schedule      ← default landing
  │     ├── Clients
  │     └── Profile
  │
  └── Client Tab Navigator
        ├── My Sessions   ← default landing
        ├── Browse
        └── Profile

+ Modal: AddAvailability (trainer only)
+ Modals: CreateClient, EditClient, TransferClients, ChangeTrainer, AddClient
```

---

## Core Business Rules (Reference)

These rules silently shape every flow below. Knowing them prevents UX confusion.

| Rule | Value | Enforced In |
|---|---|---|
| Week definition | Sunday → Saturday | `getWeekBounds()` in `server/routes.ts` |
| Slot capacity | Max **5 clients per hour slot** | `availability.maxClients`, checked on booking |
| Client session type | **2X** = 2 sessions/week, **3X** = 3 sessions/week | `user.sessionType`, enforced on booking |
| Client visibility | Clients see **all trainers'** availability and can book with any trainer. Their assigned trainer is their **default/home coach** but is not a lock. | `GET /api/availability` (unfiltered) |
| Auto-approval | Client bookings are auto-approved (no trainer confirmation) | `POST /api/sessions` sets status `approved` |
| Reschedule window | Cancel + rebook in the **same Sun–Sat week** | Weekly cap counts pending + approved sessions |
| Trainer transfer | A trainer can hand off **all their clients at once** to another trainer | `POST /api/trainer/transfer-clients` |

---

## Primary Personas

| Persona | Role | Description | Primary Goal |
|---|---|---|---|
| **Coach Lindsey** | Trainer | Gym owner managing her own schedule + the business | Keep her calendar filled and clients on a consistent rhythm |
| **Coach Heidi** | Trainer | Part-time trainer, 6–10 regular clients | Manage her slice of the schedule without stepping on other coaches |
| **Regular Rachel** | 3X Client | Established member, trains 3x/week Mon/Wed/Fri | Never think about scheduling — recurring slots "just work" |
| **New Nadia** | 2X Client | Just signed up after a consult, still learning the app | Understand her commitment, show up at the right times |
| **Flexible Fiona** | 2X Client | Work travel changes her availability week to week | Cancel + reschedule inside the week without drama |

---

## Flow 1 — First-Time Login (Both Roles)

Entry point for everyone. The app checks AsyncStorage for a cached user; if none, it shows `LoginScreen` which supports login, register, and demo mode.

```mermaid
flowchart TD
    Launch[App launches] --> Cache{Cached user<br/>in AsyncStorage?}
    Cache -->|Yes| Route{user.role?}
    Cache -->|No| Login[LoginScreen]
    
    Login --> Tab1{Pick action}
    Tab1 -->|Login| L1[Email + password]
    Tab1 -->|Register| R1[Pick role: Trainer / Client]
    Tab1 -->|Try Demo| Demo[Choose demo trainer<br/>or demo client]
    
    R1 --> R2{role = client?}
    R2 -->|Yes| R3[⚠️ Must select a<br/>trainer from list]
    R2 -->|No| R4[Trainer: just name/email/password]
    R3 --> Submit[POST /api/auth/register]
    R4 --> Submit
    L1 --> Submit2[POST /api/auth/login]
    Demo --> Submit3[POST /api/auth/demo]
    
    Submit --> Route
    Submit2 --> Route
    Submit3 --> Route
    
    Route -->|trainer| TrainerTabs[Trainer Tabs<br/>→ Schedule]
    Route -->|client| ClientTabs[Client Tabs<br/>→ My Sessions]
```

**Notable UX choices:**
- Clients **cannot register without a trainer** — this enforces the "each client is tied to one trainer" data model at the front door ✅
- Demo mode is a great on-ramse for evaluators; it seeds a working dataset (`storage.seedDemoData()`) so new viewers see a populated app immediately ✅
- Auth persistence is client-side only (AsyncStorage) — no session tokens. Fine for MVP, but means logging out / switching devices has no server-side invalidation.

---

## Flow 2 — Trainer Weekly Operations (The Daily Driver)

Lindsey opens the app most mornings to see "who's coming in today?" This is the highest-traffic trainer flow.

```mermaid
flowchart TD
    Open[Open app] --> Sched[Schedule tab<br/>default landing]
    Sched --> View[See week grouped<br/>by day of week]
    View --> D{What does Coach see?}
    
    D --> Slot1[Each hour slot:<br/>names of booked clients<br/>+ spots remaining]
    D --> Slot2[Empty slots = open capacity]
    D --> Slot3[No availability set?<br/>→ Day is hidden]
    
    View --> Action{Want to change something?}
    Action -->|Add new hours| AA[Tap '+ Add Availability'<br/>→ modal]
    Action -->|Remove hours| DA[Swipe / tap delete<br/>on a slot]
    Action -->|Book/manage client| Cli[Switch to Clients tab]
    
    AA --> AA1[Pick day, start, end,<br/>max clients default 4]
    AA1 --> AA2[POST /api/availability]
    AA2 --> Sched
    DA --> DA2[DELETE /api/availability/:id]
    DA2 --> Sched
```

**Key insight:** The Schedule tab is a **read-heavy dashboard** — most visits are just "check today's sessions." Add Availability is a monthly or seasonal task, not daily.

---

## Flow 3 — Trainer Onboards a New Client

This is the **most complex trainer flow** and the one most likely to produce support questions. It's a single form that does 3 things: creates the user account, assigns session type, AND schedules their recurring sessions.

```mermaid
flowchart TD
    Start[Clients tab] --> Tap[Tap '+ Create Client']
    Tap --> Modal[CreateClientModal opens]
    Modal --> Step1[Step 1: Basic info<br/>Name, email, password]
    Step1 --> Step2[Step 2: Session type<br/>Toggle: 2X or 3X per week]
    Step2 --> Step3[Step 3: Pick their slots<br/>from trainer's availability]
    
    Step3 --> Rule{slots.length ≤ sessionType?}
    Rule -->|No| Err[⚠️ Server rejects:<br/>'2X can only have 2 sessions']
    Rule -->|Yes| Submit[POST /api/trainer/create-client]
    
    Submit --> Backend[Server creates user<br/>AND pre-books 4 weeks<br/>of sessions at those slots]
    Backend --> Done[Client appears<br/>in Clients list<br/>with 2X or 3X badge]
```

**Why this design matters:**
- The trainer is doing onboarding **in person during the consult**, so having one flow set everything up is correct
- The 4-week lookahead means a new client immediately sees their upcoming sessions on login
- The session-type toggle is clever — it makes the limit feel like a "package" instead of a restriction

**⚠️ Friction worth noting:** The trainer has to pre-configure availability before this flow works. If a new trainer jumps straight to "Add Client," they'll hit an empty slot picker. Consider an empty-state nudge: "Set your availability first →"

---

## Flow 4 — Client Books a Session (The Core "Product Value" Flow)

This is why the app exists. Most real-world clients won't do this every day — recurring slots handle 90% of bookings — but travel weeks, sickness, and makeups all funnel through here.

```mermaid
flowchart TD
    Start[Client opens app] --> Sess[My Sessions tab<br/>sees upcoming]
    Sess --> Need{Need to<br/>change something?}
    Need -->|No| Done1[Done — app does<br/>its job quietly]
    Need -->|Add a session| Browse[Browse tab]
    Need -->|Cancel| Cancel[Tap session → Cancel<br/>DELETE /api/sessions/:id]
    
    Browse --> API[GET /api/availability<br/>?clientId=mine<br/>all trainers, unfiltered]
    API --> Filter[Server filters:<br/>- All trainers' availability<br/>- Future dates only<br/>- Skip weeks I've hit my cap<br/>  2X / 3X counts across all trainers<br/>- Skip slots I'm already in<br/>- Skip full slots max 5]
    Filter --> List[Sorted list of open hour slots<br/>by date, with trainer name shown<br/>on each card]
    
    List --> Pick[Tap a slot]
    Pick --> Confirm[Confirm?]
    Confirm -->|Yes| Book[POST /api/sessions]
    Book --> Rule{Server re-checks:<br/>- Slot still open?<br/>- Still under weekly cap?<br/>- Not a duplicate?}
    Rule -->|All good| OK[✅ Auto-approved<br/>Session appears in<br/>My Sessions]
    Rule -->|Weekly cap hit| WC[⚠️ 'Weekly limit reached.<br/>2X clients can only have<br/>2 sessions per week']
    Rule -->|Slot full| SF[⚠️ 'This time slot is full']
    
    OK --> Sess
    Cancel --> Sess
```

**This is a well-designed flow:**
- **Double-sided validation** (server filters unbookable slots before client ever sees them + validates again on submit) prevents race conditions
- **Auto-approval** removes trainer-as-bottleneck friction
- **Weekly cap messaging** explicitly references the 2X/3X language so clients understand why they're blocked
- **Cross-trainer booking:** Clients see every coach's open slots and can drop in with anyone. Their assigned trainer is still their default "home" coach for onboarding, recurring schedules, and trainer-initiated edits, but day-to-day flexibility is no longer gated by trainer assignment. The weekly 2X/3X cap is **combined across all trainers**, so a 2X client booking one with Lindsey and one with Heidi has used their week.

---

## Flow 5 — Flexible Scheduling (Cancel + Reschedule in One Week)

A specific, important variation of Flow 4. This is where Fiona's travel week happens.

```mermaid
flowchart LR
    Mon[Mon: regular session] --> Tue[Tue morning:<br/>travel comes up]
    Tue --> Open[Opens app → My Sessions]
    Open --> Cancel[Cancels Thursday session]
    Cancel --> State[Weekly count:<br/>1 used, 1 remaining<br/>of 2X cap]
    State --> Browse[Opens Browse]
    Browse --> Saturday[Books Saturday morning]
    Saturday --> Final[Week ends with<br/>still 2 sessions ✅]
```

**What makes this work:**
- The week cap is on "active" sessions (pending + approved), so a canceled session **frees up the slot in the weekly budget**
- Same Sun–Sat window means clients can't "bank" a session to next week

**Subtle risk:** There's no UI indicator on Browse like "You have 1 of 2 sessions remaining this week." The cap only shows up as an error *after* attempting to book. The `/api/client/week-sessions/:clientId` endpoint already computes this — it just isn't surfaced prominently. **Showing this count on Browse would reduce error-message friction.**

---

## Flow 6 — Trainer Reviews & Manages a Specific Client

Sometimes a trainer needs to change a client's name, email, or move them from 2X → 3X. Rarer than booking flows, but high-stakes when it happens.

```mermaid
flowchart TD
    Tab[Clients tab] --> List[List of my clients<br/>with 2X / 3X badges]
    List --> Tap[Tap a client card]
    Tap --> Edit[EditClientModal]
    Edit --> Fields[Edit name / email /<br/>session type / schedule]
    
    Fields --> F1{Changed session type?}
    F1 -->|2X → 3X| Up[Now they can book<br/>one more per week]
    F1 -->|3X → 2X| Down[⚠️ What about their<br/>already-booked 3rd<br/>session this week?]
    
    Fields --> Save[PATCH /api/trainer/update-client/:id]
    Save --> List
    
    Tab -.'Change schedule'.-> Recur[PUT /api/client/:id/recurring-sessions]
    Recur --> Cancel[Cancels all future<br/>approved sessions<br/>with this trainer]
    Cancel --> Rebook[Creates 4 weeks of<br/>new sessions at chosen slots]
```

**⚠️ Edge case to watch:** Downgrading a client from 3X to 2X mid-week doesn't retroactively cancel sessions. The server accepts the change but the client may still have 3 sessions this week. Consider: either warn the trainer at edit time OR auto-cancel the extra session.

---

## Flow 7 — Trainer Transfers All Clients (Leaving the Gym)

Rare but mission-critical. When a trainer leaves, their clients need a new coach *without gaps in service*.

```mermaid
flowchart TD
    P[Profile tab] --> Settings[Trainer Settings section]
    Settings --> Transfer[Tap 'Transfer All Clients']
    Transfer --> Modal[TransferClientsModal]
    Modal --> Pick[Pick destination trainer]
    Pick --> Confirm[Confirm — this moves<br/>ALL clients at once]
    Confirm --> API[POST /api/trainer/transfer-clients]
    API --> Effect[All clients now have<br/>new trainerId<br/>Old trainer has zero clients]
    Effect --> Gap[⚠️ But: their recurring<br/>sessions still point<br/>at the old trainer!]
```

**⚠️ Potential data integrity issue:** The transfer endpoint reassigns `user.trainerId` but (from reading the routes) doesn't appear to reassign or cancel the **existing future sessions** tied to the old trainer. Worth verifying — if true, newly transferred clients would show sessions for someone who's no longer their trainer.

---

## Flow 8 — Client Changes Their Own Trainer

A softer, self-service version of Flow 7. Now that clients can book with any trainer day-to-day, this flow only matters for changing their **default/home coach** — the trainer responsible for onboarding, recurring schedules, and trainer-initiated edits.

```mermaid
flowchart LR
    Me[Client → Profile] --> Info[Sees current trainer info]
    Info --> Change[Tap 'Change Trainer']
    Change --> Modal[ChangeTrainerModal]
    Modal --> Pick[Pick a new trainer<br/>from GET /api/trainers]
    Pick --> API[PUT /api/user/:id/trainer]
    API --> State[New trainerId saved]
    State --> Reset[⚠️ My existing sessions<br/>with the OLD trainer<br/>are still there]
```

**⚠️ Same data integrity concern as Flow 7.** Both trainer-initiated and client-initiated trainer changes should probably cancel or reassign forward-dated sessions with the prior trainer.

---

## Role Comparison — Who Sees What

```mermaid
flowchart TD
    Root[Root Navigator<br/>reads user.role]
    Root -->|trainer| T[TrainerTabNavigator]
    Root -->|client| C[ClientTabNavigator]
    
    T --> T1[Schedule<br/>all my availability<br/>+ who's booked]
    T --> T2[Clients<br/>my client list<br/>+ create/edit/transfer]
    T --> T3[Profile<br/>logout + trainer tools]
    T -.modal.-> TM[Add Availability]
    
    C --> C1[My Sessions<br/>upcoming + recurring]
    C --> C2[Browse<br/>ALL trainers'<br/>open slots]
    C --> C3[Profile<br/>logout + change trainer]
    
    style T1 fill:#1a0a12,color:#e4d7dd
    style C1 fill:#1a0a12,color:#e4d7dd
```

---

## Cross-Flow Observations & Recommendations

| # | Observation | Suggested Action |
|---|---|---|
| 1 | Weekly session count (`x of 2`) is computed server-side but not shown on Browse | Surface "You have 1 of 2 sessions left this week" as a banner on the Browse screen |
| 2 | No empty state on Clients tab when trainer hasn't set availability yet | Show "Set your weekly availability first →" linking to Add Availability |
| 2b | Browse now mixes slots from every trainer — with 3 trainers that's a lot of cards | Add a "Trainer" filter chip row alongside the existing day filter, and/or group slots visually by trainer or day. Make "My Home Coach" a quick-filter option |
| 2c | Clients with a default trainer may still want to prioritize their home coach's slots | Sort slots so their home coach's availability appears first, or badge those slots as "Your Coach" |
| 3 | Transferring clients (by trainer or self-service) doesn't cancel/reassign their existing future sessions | Add a cleanup step to `transferClients` and `updateUserTrainer` that nullifies or reassigns forward sessions |
| 4 | Downgrading 3X → 2X mid-week doesn't prune excess sessions | At minimum, warn the trainer; ideally cancel the oldest "extra" session with a confirmation |
| 5 | Sessions are always pre-booked 4 weeks out — no visibility into how this auto-extends | Consider a monthly "re-generate next 4 weeks" task, or surface "Your sessions are booked through [date]" on My Sessions |
| 6 | `TrainerRequestsScreen` exists in the codebase but sessions are auto-approved → this screen likely shows 0 results | Either remove the Requests tab/screen or reintroduce an "approval required" flow for off-schedule bookings |
| 7 | Session types are hard-coded to 2 or 3 | If the gym ever adds 4X or unlimited packages, this will require schema + validation changes in 5+ places |
| 8 | Auth is AsyncStorage only — no session tokens, no multi-device invalidation | Low priority for a small gym, but worth flagging before any privacy/compliance conversation |

---

## Conversion / Engagement Funnel (Estimated)

```mermaid
flowchart TD
    V[New client signs up] --> L[Chooses trainer, account created]
    L --> T1[Trainer runs CreateClient flow in-person<br/>assigns 2X/3X + initial slots]
    T1 --> W1[Week 1: 2–3 sessions,<br/>recurring slots 'just work']
    W1 --> W4[Week 4: sessions<br/>auto-extend]
    W4 --> Change{Life event?}
    Change -->|No| Happy[Stays on recurring]
    Change -->|Travel/sick| Flex[Uses cancel + reschedule]
    Change -->|New schedule| Edit[Trainer edits recurring]
    Change -->|Switched coaches| Leave[⚠️ Data integrity gap]
    
    style Leave fill:#f300d5,color:#fff
    style Happy fill:#1a0a12,color:#e4d7dd
```

---

## Related Documents

- `design_guidelines.md` — visual language (same brand as the marketing site)
- `replit.md` — technical architecture, API reference, demo credentials
- `server/routes.ts` — single source of truth for all endpoints and business rules
- `shared/schema.ts` — data models (Users with `sessionType`, Availability, Sessions)
- `../Lindsey-Kay-Fitness-Desktop-1/USER_FLOWS.md` — the marketing site's user flows (same brand, different product)
