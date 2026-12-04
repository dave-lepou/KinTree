# KinTree 🌳

Kintree is a multi-tenant after-school childcare and community management web app. It connects children, parents, staff, and venue administrators under one roof while keeping each organization's data separate and secure.

## Tech Stack
* **Frontend:** React, TypeScript, Vite, React Router
* **Backend & Database:** Supabase (PostgreSQL + Supabase Auth + Supabase Realtime)
* **Data Hosting & Privacy:** Hosted on Supabase's Oceania (Sydney) servers to align with New Zealand's Privacy Act 2020 for handling sensitive children's information.

---

## Project Architecture (How It Works)

If you are opening this codebase for the first time, here is how the main files connect:

```text
src/
├── app/
│   ├── App.tsx                  # Main layout shell, session hydration, role-gated navbar
│   └── router.tsx               # React Router route definitions
├── pages/
│   ├── Home.tsx                 # Role-based landing dashboard (Admin/Staff venues or Whānau portal)
│   ├── VenueRoster.tsx          # Daily roll call, attendance check-in, & approved pickups view
│   ├── ProfilePage.tsx          # Role-scoped profile editor & Kaimahi/Admin directory
│   ├── KidzZone.tsx             # Tamariki activity highlights, reactions, & kōrero feed
│   ├── StaffZone.tsx            # Internal kaimahi & admin announcements and team chat
│   └── AdminManage.tsx          # Admin governance (invite codes, enrolments, pickups, sites, roles)
├── hooks/
│   ├── useUserProfile.ts        # Reads logged-in UserProfile from React Router <Outlet/> context
│   ├── useAuthForm.ts           # Auth state, mandatory photo upload, & provider/invite metadata builder
│   ├── useAdminManageData.ts    # Admin governance queries & mutations
│   ├── useParentDashboardData.ts# Whānau children, attendance, & authorised pickups state/mutations
│   ├── useVenueRosterData.ts    # Venue details, enrolled roster, daily attendance, & approved pickups
│   ├── useKidzZoneFeed.ts       # Kidz Zone posts, reactions, & comments data layer
│   ├── useStaffZoneData.ts      # Accessible sites & internal staff-zone posts data layer
│   └── useProfilePageData.ts    # Fresh profile sync, photo upload, & org team directory queries
├── components/
│   ├── auth/
│   │   ├── Login.tsx                  # Modular 3-way sign-in & sign-up shell with required photo
│   │   ├── WhanauSignupFields.tsx   # Parent/whānau contact & home address registration inputs
│   │   └── ProviderSignupFields.tsx # Multi-site provider organisation & initial venues setup form
│   ├── parent/
│   │   ├── ParentDashboard.tsx  # Whānau dashboard coordinator
│   │   └── ...                  # Child cards, enrolment request form, & authorised pickup modals/lists
│   ├── roster/                  # Venue roll-call cards, attendance controls, & pickup verification
│   ├── kidz-zone/
│   │   ├── KidzZoneComposer.tsx # Staff/Admin post composer
│   │   └── KidzZonePostCard.tsx # Post card with reactions & inline kōrero thread
│   ├── staff-zone/
│   │   ├── StaffPostComposer.tsx# Site-scoped message & pinned announcement composer
│   │   └── StaffPostList.tsx    # Reusable announcements & team messages feed section
│   ├── profile/
│   │   ├── ProfileFormCard.tsx  # Role-scoped profile editor & photo uploader
│   │   └── KaimahiDirectoryCard.tsx # Parent-facing kaimahi & admin directory
│   ├── admin/                   # Invite codes, pending enrolments/pickups, venues, & member accordions
│   └── PrivateFeed.tsx          # Family-scoped photo & update feed
├── models/
│   └── database.ts              # TypeScript interfaces (UserProfile, Organization, Child, Venue, etc.)
├── utils/
│   └── supabaseClient.ts        # Initialized Supabase client from Vite environment variables
└── main.tsx                     # App entry point mounting <RouterProvider>
```

  1.	**`src/main.tsx` (The Starting Point):** Mounts the React app to the browser and wraps everything in so navigation works across the app.

	2.	**`src/app/router.tsx` (The Traffic Controller):** Maps URL paths (like /, /profile, /venues/:venueId, /kidz-zone, /staff-zone, /admin) to page components inside src/pages/.

	3.	**`src/app/App.tsx` (The Main Shell & Session Tracker):** Acts as the persistent page layout. It checks active sessions (getSession), listens for auth changes (onAuthStateChange), hydrates the user's profile and avatar in the header, and renders role-gated navigation.

	4.	**`src/utils/supabaseClient.ts` (The Database Bridge):** Reads your Supabase keys from .env and creates a reusable supabase client so hooks and components can talk to PostgreSQL, Auth, and Storage buckets.

	5.	**`src/models/database.ts` (Data Shapes & Types):** Defines TypeScript interfaces (UserProfile, Organization, UserRole, Child, AttendanceRecord, AuthorisedPickup, Venue, Post) so the frontend knows the exact shape of data returned from Supabase.

	6.	1.	**`src/main.tsx` (The Starting Point):** Mounts the React app to the browser and wraps everything in so navigation works across the app.

	2.	**`src/app/router.tsx` (The Traffic Controller):** Maps URL paths (like /, /profile, /venues/:venueId, /kidz-zone, /staff-zone, /admin) to page components inside src/pages/.

	3.	**`src/app/App.tsx` (The Main Shell & Session Tracker):** Acts as the persistent page layout. It checks active sessions (getSession), listens for auth changes (onAuthStateChange), hydrates the user's profile and avatar in the header, and renders role-gated navigation.

	4.	**`src/utils/supabaseClient.ts` (The Database Bridge):** Reads your Supabase keys from .env and creates a reusable supabase client so hooks and components can talk to PostgreSQL, Auth, and Storage buckets.

	5.	**`src/models/database.ts` (Data Shapes & Types):** Defines TypeScript interfaces (UserProfile, Organization, UserRole, Child, AttendanceRecord, AuthorisedPickup, Venue, Post) so the frontend knows the exact shape of data returned from Supabase.

	6.	**`src/hooks/` (Data & State Layer):** Custom hooks (useUserProfile, useAdminManageData, useParentDashboardData, useVenueRosterData, useKidzZoneFeed, useStaffZoneData, useProfilePageData) encapsulate Supabase queries, mutations, and Storage uploads away from UI presentation.

	7.	**`src/components/auth/` (Login.tsx, WhanauSignupFields.tsx, ProviderSignupFields.tsx):** Modular authentication and 3-way registration flow supporting sign-in (signInWithPassword), mandatory profile photo uploads, invite-code onboarding for Whānau/Parents and Kaimahi/Staff, and self-service multi-site Childcare Provider registration.

	8.	**`src/pages/Home.tsx & src/components/parent/ParentDashboard.tsx` (Role-Based Dashboards):** Renders organization/assigned venues for admin and staff, or the Whānau portal (enrolled tamariki, daily attendance badges, enrolment requests, and authorised pickups) for parent users.

	9.	**`src/pages/VenueRoster.tsx & src/components/roster/` (Daily Roll Call & Door Verification):** Displays enrolled children at a selected venue with circular photo avatars, medical/dietary alerts, approved authorised pickups, and daily attendance controls (present, absent, picked-up).

	10.	**`src/pages/ProfilePage.tsx & src/components/profile/` (Role-Scoped Profiles & Kaimahi Directory):** Lets users manage their mandatory profile photo and role-specific contact details while giving parents a kaimahi & leadership directory with photos and bios.

	11.	**`src/pages/KidzZone.tsx, src/pages/StaffZone.tsx, & src/components/PrivateFeed.tsx` (Community, Whānau & Internal Spaces):** Separates public Kidz Zone moments, family-scoped Private Feed posts, and staff/admin-only operational announcements and shift handovers.

	12.	**`src/pages/AdminManage.tsx & src/components/admin/` (Admin Governance):** Allows administrators to manage organization invite codes, review and approve/decline whānau enrolment and authorised pickup requests, enrol/edit tamariki with mandatory photos, manage venues, assign member roles, and allocate staff to specific sites (staff_venues).
	
  13. **`supabase/rls_policies.sql` (Database Security):** PostgreSQL Row Level Security and Storage bucket policies ensuring multi-tenant isolation, child safety, and role-scoped access across profiles, children, attendance, authorised_pickups, venues, staff_venues, posts, and profile-photos.

	7.	**`src/components/auth/Login.tsx` (Authentication & Role-Scoped Sign-Up):** Handles sign-in (signInWithPassword) and invite-code registration (signUp) with mandatory profile photo uploads and role-specific onboarding fields for Whānau/Parents and Kaimahi/Staff.

	8.	**`src/pages/Home.tsx & src/components/parent/ParentDashboard.tsx` (Role-Based Dashboards):** Renders organization/assigned venues for admin and staff, or the Whānau portal (enrolled tamariki, daily attendance badges, enrolment requests, and authorised pickups) for parent users.

	9.	**`src/pages/VenueRoster.tsx & src/components/roster/` (Daily Roll Call & Door Verification):** Displays enrolled children at a selected venue with circular photo avatars, medical/dietary alerts, approved authorised pickups, and daily attendance controls (present, absent, picked-up).

	10.	**`src/pages/ProfilePage.tsx & src/components/profile/` (Role-Scoped Profiles & Kaimahi Directory):** Lets users manage their mandatory profile photo and role-specific contact details while giving parents a kaimahi & leadership directory with photos and bios.

	11.	**`src/pages/KidzZone.tsx, src/pages/StaffZone.tsx, & src/components/PrivateFeed.tsx` (Community, Whānau & Internal Spaces):** Separates public Kidz Zone moments, family-scoped Private Feed posts, and staff/admin-only operational announcements and shift handovers.

	12.	**`src/pages/AdminManage.tsx & src/components/admin/` (Admin Governance):** Allows administrators to manage organization invite codes, review and approve/decline whānau enrolment and authorised pickup requests, enrol/edit tamariki with mandatory photos, manage venues, assign member roles, and allocate staff to specific sites (staff_venues).
	
  13. **`supabase/rls_policies.sql` (Database Security):** PostgreSQL Row Level Security and Storage bucket policies ensuring multi-tenant isolation, child safety, and role-scoped access across profiles, children, attendance, authorised_pickups, venues, staff_venues, posts, and profile-photos.

  14. **`supabase/multi_site_provider_signup.sql` (Multi-Organisation Onboarding Trigger):** Extends public.organizations with provider contact/region metadata and upgrades the handle_new_user() SECURITY DEFINER trigger to atomically create organisations, multiple initial venues, staff_venues assignments, admin profiles, and unique Whānau & Kaimahi invite codes.

---

## Getting Started Locally

Follow these steps to run Kintree on your own machine:

### 1. Clone the Repository
```bash
git clone [https://github.com/dave-lepou/KinTree.git](https://github.com/dave-lepou/KinTree.git)
cd KinTree
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set up Environment Variables
For security, API keys are never pushed to GitHub. Create a new file named .env in the root folder (right next to package.json) and add your Supabase credentials:
env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key

### 4. Start the Development Server
```bash
npm run dev
```

---

## My Build Log

### Phase 1: Database & Compliance Planning
-	Researched NZ Privacy Act 2020 requirements for children's medical and dietary data.
-	Designed the relational schema (organizations, venues, profiles, children, attendance, posts) and created the tables in Supabase (Sydney region).
-	Seeded an initial organization, venue, and admin profile linked to a Supabase Auth User UUID.

### Phase 2: Frontend Foundation & Routing
-	Initialized the React + TypeScript + Vite project.
-	Configured React Router (src/app/router.tsx) and connected it in src/main.tsx.
-	Set up .gitignore so .env credentials stay off GitHub.
-	Built a temporary ConnectionTest component to confirm the frontend could read data from the organizations table.

### Phase 3: Authentication & Session Management
-	Built the Login component (src/components/auth/Login.tsx) with loading, success, and error states.
-	Updated src/app/App.tsx to track active user sessions across page refreshes and added a Log Out button.
-	Verified login and logout using the seeded admin account.

### Phase 4: User Profiles & Multi-Tenant Context
-	Defined TypeScript interfaces for user profiles, roles (admin, staff, parent), and organizations in src/models/database.ts.
-	Updated src/app/App.tsx to query the profiles table (joined with organizations) whenever a user logs in.
-	Displayed the logged-in user's name, role badge, and organization in the app header and welcome dashboard.

### Phase 5: Row Level Security (RLS) & Role-Based Dashboards
-	Enabled PostgreSQL Row Level Security across all 6 tables (organizations, venues, profiles, children, attendance, posts) using helper functions (get_my_org_id() and get_my_role()).
-	Version-controlled the security policies in supabase/rls_policies.sql.
-	Shared logged-in user profile data through React Router's Outlet context and a custom useUserProfile hook.
-	Built the role-based Home dashboard (src/pages/Home.tsx) displaying organization venues for admins and staff.

### Phase 6: Venue Roster & Daily Attendance Check-In
-	Added Child and AttendanceRecord TypeScript interfaces to src/models/database.ts.
-	Linked venue cards on the Home dashboard to dynamic /venues/:venueId roster routes.
-	Built src/pages/VenueRoster.tsx to display enrolled children, highlight medical/dietary requirements, and insert or update daily attendance records in Supabase.

### Phase 7: Parent (Whānau) Dashboard & Route Privacy Guard
-	Built src/components/parent/ParentDashboard.tsx to display a parent's linked children and live attendance badges (Checked In, Marked Absent, Picked Up, Awaiting Check-In).
-	Added a role guard to src/pages/VenueRoster.tsx so parent accounts cannot access the full venue roll call.

### Phase 8: Whānau Onboarding, Kidz Zone & Private Feed
-	Added invite-code parent registration and enrolment approval workflows so whānau can sign up and request child enrolment.
-	Built KidzZone (/kidz-zone) and PrivateFeed (/private-feed) with public Supabase Storage serving (posts-photos) for feed images and navbar visibility control on login.

### Phase 9: Staff Zone, Role Management & Site-Scoped Assignments
-	Added staff_venues and is_assigned_to_venue() to scope kaimahi (staff) access to assigned sites while keeping full organization control with admins.
-	Built src/pages/StaffZone.tsx (/staff-zone) for pinned staff announcements and internal team messaging, visible only to staff and admin accounts.
-	Updated src/pages/AdminManage.tsx with role management (parent, staff, admin) and venue assignment checkboxes, and filtered src/pages/Home.tsx so staff only see their assigned venues.

### Phase 10: Dark Forest UI Polish, Attendance Query Alignment & Two-Code Kaimahi Onboarding
-	Restyled core views (Login, Home, VenueRoster, StaffZone, AdminManage) around the dark forest-green design system.
-	Updated VenueRoster.tsx to query and write attendance records by child_id and date (avoiding missing venue_id column errors on attendance).
-	Added staff_invite_code to organizations, updated handle_new_user() and the on_auth_user_created trigger on auth.users to assign parent or staff roles from invite codes, and added a Whānau / Parent vs. Kaimahi / Staff selector in Login.tsx.
-	Refactored AdminManage.tsx with separate Kaimahi & Admins (staff <-> admin role updates + inline site checkboxes) and searchable Whānau / Parents collapsible accordions.

### Phase 11: Role-Scoped Profiles, Mandatory Photos & Whānau Tamaiti Enrolment
-	Extended public.profiles (avatar_url, phone, address, alt_contacts, bio) and configured the profile-photos Supabase Storage bucket with RLS policies supporting sign-up uploads, authenticated profile/child photo updates, and public read access.
-	Enforced mandatory profile and tamaiti photo validation across sign-up (Login.tsx), profile saves (ProfilePage.tsx), parent enrolment requests (ParentDashboard.tsx), and admin enrolment/editing (AdminManage.tsx) in line with NZ Privacy Act 2020 child-safety identification standards.
-	Built src/pages/ProfilePage.tsx (/profile) with role-specific fields—keeping kaimahi personal phone numbers private while displaying a kaimahi & leadership team directory (photos and bios) to parents.
-	Upgraded ParentDashboard.tsx, VenueRoster.tsx, AdminManage.tsx, and App.tsx with circular photo avatars, direct parent child-photo uploads, and a collapsible parent tamaiti enrolment request form.

### Phase 12: Authorised Pickups Workflow & Door Verification
-	Created public.authorised_pickups with RLS policies so parents can submit pending pickup nominations with mandatory photos (pickups/ in profile-photos) and revoke access, admins can approve or decline requests, and all kaimahi/staff in the organisation can view approved pickups.
-	Added AuthorisedPickup and PickupStatus types in src/models/database.ts.
-	Updated ParentDashboard.tsx to nominate authorised pickup people (with mandatory photo, full name, relationship, and phone), view Pending Approval / Approved / Declined badges, and remove entries.
-	Added a Pending Authorised Pickup Requests review queue to AdminManage.tsx and surfaced approved authorised pickups (circular photo, name, relationship, and phone) directly on each child's roll-call card in VenueRoster.tsx.

### Phase 13: Modular Feature Architecture & React 19 Refactor
-	Reorganized the frontend into clear architectural layers: src/app/ (layout shell and router), src/pages/ (route-level coordinators), src/hooks/ (domain data and Supabase mutation hooks), and src/components/feature/ (focused UI sub-components across auth/, admin/, parent/, roster/, kidz-zone/, staff-zone/, and profile/).
-	Extracted monolithic page logic into dedicated custom hooks (useAdminManageData, useParentDashboardData, useVenueRosterData, useKidzZoneFeed, useStaffZoneData, useProfilePageData) and eliminated any casts in favor of strict TypeScript Supabase row interfaces.
-	Aligned state management with React 19 lint standards by deriving loading/display state cleanly and avoiding synchronous setState calls inside useEffect.

### Phase 14: Multi-Site Provider Sign-Up & Modular Auth Architecture
- **Self-Service Childcare Provider Onboarding:** Added a 3-way registration selector (`Whānau`, `Kaimahi`, `Provider`) allowing new childcare providers to register their organisation, configure one or more initial sites/venues, and automatically generate unique `WHANAU-XXXXXX` and `KAIMAHI-XXXXXX` invite codes.
- **Atomic Database Provisioning:** Extended `public.organizations` (`contact_email`, `contact_phone`, `region`) and upgraded the PostgreSQL `handle_new_user()` trigger to atomically provision the organisation, admin profile (with mandatory photo), initial venues, and `staff_venues` mappings in a single transaction.
- **Modular Auth Refactor:** Extracted state management, photo upload handling, and validation out of `Login.tsx` into `src/hooks/useAuthForm.ts`, `WhanauSignupFields.tsx`, and `ProviderSignupFields.tsx`.


---

## Git Workflow

I've used feature branches for each step so main always stays stable:
	1.	Create a branch from main: git checkout -b feature/your-feature-name
	2.	Commit changes in small steps with clear messages.
	3.	Merge back into main once tested and working.

---

# React + TypeScript + Vite Template

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
