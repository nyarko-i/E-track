# E-Track — IT Deployment Project Management Platform

E-Track is an internal project management platform built for **Enable IT Ghana**. It provides a live dashboard for tracking IT deployment projects, managing risks, logging meeting minutes, and generating AI-powered reports — all in one place.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Authentication](#authentication)
- [User Roles](#user-roles)
- [API Routes](#api-routes)
- [AI Features](#ai-features)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Database Setup](#database-setup)
- [Deployment](#deployment)
- [Security](#security)

---

## Overview

E-Track is a full-stack Next.js 16 application used internally by the Enable IT Ghana team to manage client IT deployment projects. It supports real-time project status tracking, milestone management, risk detection, meeting minutes processing, and automated AI-generated reports.

Access is restricted to Enable IT Ghana team members only. Users sign in via Google OAuth and are assigned a role by an administrator.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL (Supabase) |
| ORM | Prisma v7 |
| Authentication | NextAuth.js v5 (Auth.js) |
| AI | Google Gemini (`@google/generative-ai`) |
| Rate Limiting | Upstash Redis + Ratelimit |
| PDF Export | jsPDF |
| UI Components | Radix UI primitives |
| Icons | React Icons (Remix Icons) |
| Deployment | Vercel |

---

## Features

### Dashboard
- Live overview of all active IT deployment projects
- Summary stats: total projects, active, completed
- Sortable and searchable project table with DO number, client, owner, status, progress, and priority
- Stale project alerts for projects with no updates in over 7 days
- Card view on mobile for responsive layout

### Projects
- Full project detail pages with tabbed sections: Overview, Milestones, Risks, Updates, Minutes, Reports
- Create new projects with DO number, client name, owner, start/end dates, priority
- Milestone tracking with completion percentage auto-calculated
- Manual project updates with progress notes, priority notes, and risk notes
- Project status: On Track, At Risk, Delayed, Completed, Awaiting Hardware
- Archive projects when complete

### Risk Register
- Manual risk creation with title, description, severity, and assigned owner
- AI-powered risk scanning — Gemini analyses project updates and meeting notes to surface potential risks automatically
- Risk severity levels: Low, Medium, High, Critical
- Risk status tracking: Open, In Progress, Resolved

### Meeting Minutes
- Submit raw meeting notes per project
- AI processes notes to extract structured action items, risks, and a clean summary
- Apply extracted data directly to project updates and risk register

### Reports
- AI-generated project snapshot reports covering status, progress, risks, and recommendations
- Weekly summary reports across multiple projects
- Export reports to PDF for client sharing
- Report archive per project

### Admin
- User management panel (Admin only)
- View all registered users with their roles and last login
- Promote or demote users between roles: Viewer, Delivery Owner, Admin

### Notifications
- Automated cron job runs every 5 days to flag stale projects
- Configurable via `vercel.json`

---

## Project Structure

```
etrack/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx               # Auth layout (no sidebar)
│   │   └── login/
│   │       └── page.tsx             # Login page with Google OAuth
│   ├── (dashboard)/
│   │   ├── layout.tsx               # Dashboard layout with sidebar + navbar
│   │   └── page.tsx                 # Main dashboard page
│   ├── admin/
│   │   ├── layout.tsx
│   │   └── users/
│   │       └── page.tsx             # Admin user management
│   ├── api/
│   │   ├── admin/users/[id]/        # Promote/demote user role
│   │   ├── ai/
│   │   │   ├── report/              # AI report generation
│   │   │   ├── risks/               # AI risk scanning
│   │   │   └── summary/             # AI meeting minutes summary
│   │   ├── auth/[...nextauth]/      # NextAuth handler
│   │   ├── cron/                    # Stale project cron job
│   │   ├── milestones/              # Milestone CRUD
│   │   ├── minutes/                 # Meeting minutes CRUD
│   │   ├── projects/                # Project CRUD
│   │   ├── risks/                   # Risk CRUD
│   │   └── updates/                 # Project updates CRUD
│   ├── projects/
│   │   ├── [id]/page.tsx            # Project detail page
│   │   ├── new/page.tsx             # New project form
│   │   └── page.tsx                 # Projects list
│   ├── reports/
│   │   └── page.tsx                 # Reports page
│   ├── globals.css
│   └── layout.tsx                   # Root layout
├── components/
│   ├── dashboard/
│   │   ├── project-table.tsx        # Main dashboard table
│   │   ├── stale-alert.tsx          # Stale project banner
│   │   ├── stat-card.tsx            # Summary stat cards
│   │   └── users-client.tsx         # Admin users table
│   ├── projects/
│   │   ├── new-project-form.tsx     # Create project form
│   │   ├── project-detail.tsx       # Full project detail tabs
│   │   └── reports-client.tsx       # Reports tab client component
│   └── ui/
│       ├── badge.tsx
│       ├── button.tsx
│       ├── card.tsx
│       ├── empty-state.tsx
│       ├── input.tsx
│       ├── login-button.tsx         # Google sign-in button
│       ├── login-logo.tsx           # App logo (client component)
│       ├── modal.tsx
│       ├── navbar.tsx               # Top navigation bar
│       ├── progress-bar.tsx
│       ├── select.tsx
│       ├── shell.tsx                # Page shell wrapper
│       ├── sidebar.tsx              # Collapsible sidebar + mobile drawer
│       └── textarea.tsx
├── lib/
│   ├── auth.ts                      # NextAuth config + session callbacks
│   ├── gemini.ts                    # Google Gemini AI client
│   ├── prisma.ts                    # Prisma client singleton
│   ├── rate-limit.ts                # Upstash rate limiting
│   └── utils.ts                     # Utility functions (cn, etc.)
├── prisma/
│   ├── schema.prisma                # Database schema
│   ├── seed.ts                      # Database seeder
│   └── migrations/                  # SQL migration history
├── public/
│   └── logo.png                     # App logo
├── types/
│   └── index.ts                     # Shared TypeScript types
├── proxy.ts                         # Edge middleware (auth guard)
├── next.config.ts
├── tailwind.config.ts
├── vercel.json                      # Cron job config
└── package.json
```

---

## Database Schema

### Models

**User** — created on first Google sign-in. Defaults to `VIEWER` role until promoted by an admin.

**Project** — core entity. Tracks DO number, client name, owner, status, priority, progress, and dates.

**Milestone** — ordered checklist items per project. Progress percentage is derived from completion ratio.

**ProjectUpdate** — chronological log entries per project. Can be created manually or auto-populated from AI-processed meeting minutes.

**Risk** — structured risk register per project. Can be manually created or AI-detected.

**MeetingMinutes** — stores raw meeting notes plus the AI-extracted structured output (action items, risks, summary).

**Report** — archive of AI-generated reports. Linked to projects via a join table (`ReportProject`) to support multi-project reports.

### Enums

| Enum | Values |
|---|---|
| Role | ADMIN, DELIVERY_OWNER, VIEWER |
| ProjectStatus | ON_TRACK, AT_RISK, DELAYED, COMPLETED, AWAITING_HARDWARE |
| Priority | LOW, MEDIUM, HIGH, CRITICAL |
| RiskSeverity | LOW, MEDIUM, HIGH, CRITICAL |
| RiskStatus | OPEN, IN_PROGRESS, RESOLVED |
| ReportType | WEEKLY_SUMMARY, PROJECT_SNAPSHOT, RISK_REPORT |
| UpdateSource | MANUAL, AI_MINUTES |

---

## Authentication

Authentication is handled by **NextAuth.js v5 (Auth.js)** with the **Prisma adapter**.

- Provider: **Google OAuth**
- Users sign in with their Gmail accounts
- On first sign-in, a user record is created with `VIEWER` role
- An admin must manually promote users to `DELIVERY_OWNER` or `ADMIN`
- Session includes `id`, `name`, `email`, `image`, and `role`

A Microsoft Entra ID (Azure AD) provider is pre-configured in `lib/auth.ts` and can be switched on when the company moves to work accounts.

---

## User Roles

| Role | Permissions |
|---|---|
| **VIEWER** | View all projects, milestones, risks, updates, and reports |
| **DELIVERY_OWNER** | All Viewer permissions + create/edit projects, add updates, submit minutes, manage risks |
| **ADMIN** | All Delivery Owner permissions + manage users, promote/demote roles |

---

## API Routes

| Method | Route | Description | Auth Required |
|---|---|---|---|
| GET/POST | `/api/projects` | List all / create project | Yes |
| GET/PATCH/DELETE | `/api/projects/[id]` | Get / update / delete project | Yes |
| GET/POST | `/api/milestones` | List / create milestone | Yes |
| PATCH/DELETE | `/api/milestones/[id]` | Update / delete milestone | Yes |
| GET/POST | `/api/risks` | List / create risk | Yes |
| PATCH/DELETE | `/api/risks/[id]` | Update / delete risk | Yes |
| POST | `/api/updates` | Create project update | Yes |
| POST | `/api/minutes` | Submit meeting minutes | Yes |
| POST | `/api/ai/summary` | AI: process meeting minutes | Yes |
| POST | `/api/ai/risks` | AI: scan for risks | Yes |
| POST | `/api/ai/report` | AI: generate report | Yes |
| PATCH | `/api/admin/users/[id]` | Update user role | Admin only |
| GET | `/api/cron` | Stale project check | Cron secret |

---

## AI Features

All AI features use **Google Gemini** via `@google/generative-ai`.

### Meeting Minutes Summary (`/api/ai/summary`)
Processes raw meeting notes and returns:
- A clean structured summary
- Extracted action items as JSON
- Identified risks as JSON

### Risk Scanner (`/api/ai/risks`)
Analyses the project's updates, milestones, and existing risks to surface potential new risks with title, description, and suggested severity.

### Report Generator (`/api/ai/report`)
Generates a full written project report covering:
- Executive summary
- Current status and progress
- Milestone overview
- Risk analysis
- Recommendations

All AI endpoints are rate-limited using **Upstash Redis** to prevent abuse.

---

## Environment Variables

Create a `.env` file in the root with the following:

```env
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# NextAuth
AUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Google Gemini AI
GEMINI_API_KEY="your-gemini-api-key"

# Upstash Redis (rate limiting)
UPSTASH_REDIS_REST_URL="https://..."
UPSTASH_REDIS_REST_TOKEN="your-token"

# Cron job secret
CRON_SECRET="your-cron-secret"
```

### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable the **Google+ API**
4. Go to Credentials → Create OAuth 2.0 Client ID
5. Add `http://localhost:3000/api/auth/callback/google` as an authorised redirect URI
6. For production add `https://yourdomain.com/api/auth/callback/google`

---

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (Supabase recommended)
- Google Cloud project with OAuth credentials
- Google Gemini API key
- Upstash Redis instance

### Installation

```bash
# Clone the repository
git clone https://github.com/nyarko-i/E-track.git
cd E-track

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Fill in all values in .env

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# (Optional) Seed the database with sample data
npm run seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Database Setup

### Run Migrations

```bash
npx prisma migrate dev --name init
```

### Generate Prisma Client

```bash
npx prisma generate
```

### View Database (Prisma Studio)

```bash
npx prisma studio
```

### Seed Sample Data

```bash
npm run seed
```

---

## Deployment

The app is deployed on **Vercel**.

### Steps

1. Push code to GitHub
2. Import the repository in [Vercel](https://vercel.com)
3. Add all environment variables from `.env` in the Vercel project settings
4. Deploy

### Cron Job

The stale project check runs automatically via Vercel Cron as configured in `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron",
      "schedule": "0 9 */5 * *"
    }
  ]
}
```

This runs at 9:00 AM every 5 days and flags projects with no updates.

---

## Security

- **Edge middleware** (`proxy.ts`) guards all routes — unauthenticated requests are redirected to `/login`
- **Role-based access control** is enforced in every API route handler
- **Rate limiting** on all AI endpoints via Upstash Redis
- **CVE-2025-29927** acknowledged — middleware alone is not a security boundary; all security checks are duplicated in individual route handlers
- Static assets and Next.js internals (`/_next/*`, `/login`, `/api/auth`) are whitelisted in the proxy matcher
- Google OAuth restricts sign-in — only users with valid accounts can authenticate (domain restriction can be added in `lib/auth.ts`)

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server (webpack mode) |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed the database |

---

## Version

**E-Track v1.0** — Internal use only, Enable IT Ghana