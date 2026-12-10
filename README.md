# EventCraft — Event Management & Registration Platform

Full-stack web application where organizations sign up, create events, build custom public landing pages without code, configure dynamic registration forms and ticket categories, publish shareable registration links, and manage participants from a dashboard.

- **Live Website:** [https://live-event-craft.vercel.app/](https://live-event-craft.vercel.app/)
- **Demo Video:** [Watch walkthrough (Google Drive)](https://drive.google.com/file/d/15uleqlrMs9dLUnEaa9Cx-TmEVQxvKaJb/view?usp=sharing)

---

## How It Works

1. **Create Organization Profile:** An organizer signs up and creates their organization profile.
2. **Create Multiple Events & Get Public Links:** Under that organization, the organizer can create multiple events customizing each landing page, registration form, and ticket categories and get a unique shareable link (`/event/<slug>`) for each event.
3. **Register & Get Tickets:** Any visitor can open an event's link without logging in, pick an available free ticket, complete registration, and receive a confirmation page (with a downloadable QR ticket) and email.

---

## Tech Stack & Rationale

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Single codebase for UI and server logic. Async Server Components read directly from PostgreSQL, while Server Actions handle every mutation with built-in Origin CSRF checks. |
| Styling & UI | **Tailwind CSS + shadcn/ui** | Clean, accessible, responsive primitives owned directly inside `components/ui/` with minimal runtime overhead. |
| Database & ORM | **PostgreSQL (Neon) + Prisma** | Relational integrity for organizations, events, ticket tiers, and registrations (`@@unique([eventId, email])` prevents duplicate signups, and `$transaction` enforces atomic seat reservation). Neon provides pooled connections (`DATABASE_URL`) for app queries and direct connections (`DIRECT_URL`) for Prisma migrations. |
| Flexible Page & Form Storage | **PostgreSQL `JSONB` columns** | `Event.page`, `Event.form`, and `Registration.answers` vary per event and are always loaded/saved as whole structures. Storing them in `JSONB` (validated by Zod on every write) avoids complex EAV/join tables while keeping core counts and relations normalized. |
| Validation | **Zod** | Single source of truth for server-side validation and derived TypeScript types (`z.infer`). |
| Auth | **`bcryptjs` + `jose` (HS256 JWT in `httpOnly` cookie)** | Explicit, lightweight session auth without third-party auth library lock-in. |
| Media Uploads | **Cloudinary (unsigned browser upload)** | Uploads images directly from browser to Cloudinary via `fetch`, keeping binary files off the Next.js server while validating saved URLs on the server. |
| Email | **Nodemailer + Gmail SMTP** | Sends confirmation emails with Registration ID and event details inside a best-effort `try/catch` so SMTP issues never block registration. |

---

## Architecture Pattern

- **Pages read, Actions write:** Async Server Components query Prisma directly (no `GET` API routes, no `useEffect` data fetching). Only CSV export uses a Route Handler (`app/dashboard/events/[id]/export/route.ts`).
- **Every mutation is a Server Action** in `actions/` following 4 steps:
  1. Authenticate & check ownership (`requireOrg()` or `getOwnedEvent(eventId)` → `notFound()` on unauthorized access).
  2. Validate payload on the server with Zod.
  3. Persist with Prisma (using `$transaction` for ticket updates and atomic capacity/stock increments).
  4. `revalidatePath(...)` or `redirect(...)`.

---

## Database ER Diagram

```mermaid
erDiagram
  Organization ||--o{ Event : owns
  Event ||--o{ TicketCategory : defines
  Event ||--o{ Registration : collects
  TicketCategory ||--o{ Registration : assigns

  Organization {
    string id PK
    string name
    string email UK
    string phone
    string passwordHash
    string logoUrl
    string description
  }

  Event {
    string id PK
    string organizationId FK
    string slug UK
    string name
    string description
    string category
    boolean isOnline
    string location
    datetime startsAt
    datetime endsAt
    string contactEmail
    string contactPhone
    string bannerUrl
    string logoUrl
    EventStatus status
    int capacity
    int registeredCount
    datetime registrationStartsAt
    datetime registrationEndsAt
    json page
    json form
  }

  TicketCategory {
    string id PK
    string eventId FK
    string name
    int quantity
    int soldCount
  }

  Registration {
    string id PK
    string eventId FK
    string ticketCategoryId FK
    string fullName
    string email
    string phone
    json answers
    datetime createdAt
  }
```

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

   `.env.example`:
   ```env
   # Neon PostgreSQL (pooled for app queries, direct for Prisma migrations)
   DATABASE_URL="postgresql://user:password@ep-example-pooler.region.aws.neon.tech/neondb?sslmode=require"
   DIRECT_URL="postgresql://user:password@ep-example.region.aws.neon.tech/neondb?sslmode=require"

   # Auth (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   SESSION_SECRET="replace-with-at-least-32-random-characters"

   # Cloudinary unsigned browser upload
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=""

   # Gmail SMTP for confirmation emails
   GMAIL_USER=""
   GMAIL_APP_PASSWORD=""

   # Base URL used in confirmation emails
   APP_URL="http://localhost:3000"
   ```

3. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Test Credentials

Create/use this organization account on `/signup` (or log in on `/login` once created in your environment):

- **Email:** `demo@eventcraft.example`
- **Password:** `DemoPass123!`

---

## Features Status

### Completed (Core Modules 1–9 + UI/UX)
- **Organization Auth:** Sign up (with optional Cloudinary logo), login, logout, `httpOnly` HS256 JWT cookie, strict server-side org isolation (`requireOrg` / `getOwnedEvent` returning 404 across organizations).
- **Organization Dashboard:** Single `Promise.all` fetch for total events, active events, total registrations, upcoming/past events, and latest 5 registrations with quick event creation.
- **Event Creation & Editing:** Auto-generated editable slug, category selection, online/offline toggle, IST/UTC handling, banner/logo uploads, and step tabs (`1 Details · 2 Tickets · 3 Page · 4 Form · Participants`).
- **Ticket Categories & Capacity:** Event capacity, registration open/close window, add/edit/remove ticket categories in one transaction with safeguards against deleting sold categories or reducing counts below sold/registered totals.
- **Landing Page Builder (Core):** Classic and Modern templates, primary/background color pickers, sans/serif font selection via CSS variables, highlights, 7 section types (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), native HTML5 drag-and-drop + Up/Down/Remove reordering, type-specific item editors, Google Maps link for offline venues, and live side-by-side preview.
- **Dynamic Registration Form Builder:** Locked core fields (`Full name`, `Email`, `Phone`), 9 custom field types (`text`, `textarea`, `email`, `phone`, `number`, `select`, `radio`, `checkbox`, `date`), required toggle, custom choice options, Up/Down/Remove reordering, and live preview.
- **Publishing & Public Link:** Publish (requires ≥ 1 ticket category), Unpublish, Close registrations, Reopen, Cancel (`confirm()`), Delete (`confirm()` + cascade), copyable `/event/<slug>` URL.
- **Public Registration & Confirmation:** `DRAFT` events return 404; displays remaining capacity/tickets, closed/sold-out/cancelled states, client + server validation, atomic seat reservation transaction, duplicate email protection, confirmation page (`/event/<slug>/done/[regId]`) with a **downloadable QR code ticket**, and Gmail SMTP confirmation email.
- **Event Management Dashboard:** Live seat/category counters, GET search (`q`) + ticket + date-range filters, participant detail page showing all custom responses, and CSV export protected against formula injection (`'`).
- **UI/UX:** Responsive layouts (mobile, tablet, desktop), `isPending` submit states, empty states, `loading.tsx` skeletons, and `app/error.tsx` boundary.

---

## Assumptions

1. **Free registrations only:** No payment integration is included, per assignment instructions.
2. **Phone formats:** Public participant registration requires a 10-digit numeric mobile number matching `^[0-9]{10}$`; organization signup and event contact phone fields accept general phone formats (`7–20` characters of digits, spaces, `+`, `-`, `()`).
3. **Timezone handling:** `datetime-local` inputs are converted to UTC ISO strings in the browser before submission, stored as UTC in PostgreSQL, and formatted for display in `Asia/Kolkata` (`IST`).
4. **Category quantities vs. event capacity:** Individual ticket category quantities may sum to more than overall `Event.capacity` (allowing flexible ticket pools), while the registration transaction enforces **both** `registeredCount < capacity` and `soldCount < quantity`.
5. **Publishing prerequisite:** An event must have at least one ticket category configured before it can transition from `DRAFT` to `PUBLISHED`.
6. **Best-effort email delivery:** Confirmation emails run in a `try/catch`; if Gmail SMTP credentials are omitted or fail at send time, the error is logged and the participant registration still succeeds.
