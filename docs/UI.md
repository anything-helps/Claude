# Pathfinders Client Management — UI & UX Blueprint

_Last updated: 2025-01-10_

This guide specifies the Flutter UI scaffolding required to satisfy the responsive, role-aware experience for Pathfinders Client Management.

## 1. Design Principles
- **HIPAA-first**: Avoid displaying unnecessary PHI; progressive disclosure with explicit user actions.
- **Role-aware rendering**: Widgets wrap in `RoleAwareWidget` to ensure server-authorized actions only.
- **Responsive layouts**: Three breakpoints—mobile (<768 px), tablet (768–1024 px), desktop (>1024 px). Ultra-wide (>1920 px) uses expanded tables and multi-column dashboards.
- **Offline resilience**: Offline banner + sync indicators; drafts stored locally with status chips.
- **Accessibility**: WCAG 2.1 AA compliance; high-contrast mode, scalable fonts (UserSettings.font_size), screen reader labels on all controls.

## 2. Navigation Structure
### Mobile
- Bottom navigation with primary tabs: Dashboard, Clients, Services, Inbox, More.
- Floating action button for quick actions (log service, add client, contact attempt).

### Tablet
- Permanent left rail with icons + labels; collapsible detail drawer for client info.
- Split view (list/detail) for Clients, Services, Discussions.

### Desktop
- Persistent sidebar navigation + secondary top bar for filters.
- Dashboard uses multi-column grid (cards, charts, alerts).
- Ultra-wide layout enables tri-pane client view (overview, services, notes simultaneously).

## 3. Core Screens & Flows

### 3.1 Login & Onboarding
- `LoginScreen`: Google OAuth button, information about allowed domains, HIPAA notice.
- `FirstRunChecklist`: After first login, confirm HIPAA training/BAA status; display OrgConfig alerts.

### 3.2 Dashboards
- `DashboardScreen` (Role aware):
  - CaseManager: caseload summary, pending enrollments, upcoming sessions.
  - ServiceProvider: draft services, reminders, expense status.
  - Manager/Admin: KPIs (claim timeliness, duplicates, staff coverage), emergency mode banner.
  - Leadership: de-identified metrics, trend charts.
- Widgets implement `DashboardCard` pattern with skeleton states for loading.

### 3.3 Client List & Detail
- `ClientListView`:
  - Filters: status, tags, region, program, search.
  - Multi-select for bulk actions (e.g., notify, export) restricted to permitted roles.
- `ClientDetailScreen` tabs:
  1. **Overview**: Demographics, status chips, alerts (eligibility, paperwork due, holds). Quick actions: start service, log contact.
  2. **Services & Claims**: Timeline view + sortable table (status, duration, revenue). Inline duplicate indicators.
  3. **Documents**: Grid/list with classification badges, version history.
  4. **Discussions**: Threaded conversation with composer supporting attachments.
  5. **Stability Plan**: Read-only view with edit button (if CaseManager).
  6. **Contact Attempts**: Chronological log with add button.
  7. **Analytics** (Managers/Admin): per-client metrics.

### 3.4 Enrollment & Intake
- `EnrollmentWizard` (multi-step):
  1. Identity & consent
  2. Contact & demographics
  3. Eligibility prerequisites (ProviderOne/SSN optional fields)
  4. Program selection & risk/health needs
  5. Digital signatures
- Offline indicator, duplicate warnings modals, capacity alert banner.
- `IntakeFlow`: Stepper with autosave, AI stability plan preview panel.

### 3.5 Service Reporting
- `ServiceEntryScreen` with segmented control for modes.
- Stepper layout: Select client → Capture details/transcript → Review AI-generated note → Sign/Submit.
- Compliance checklist panel showing status (duration multiple, location, signature, duplicates).
- Post-submission toast + quick link to next report.

### 3.6 Duplicate Resolution Center
- `DuplicateResolutionScreen`: table grouped by client with conflict indicators.
- Actions: Reassign, mark non-billable, escalate. Role-aware toolbars.

### 3.7 ETR Queue
- `ETRListView`: Kanban columns for each status (Draft, Pending Case Manager, Pending Admin, Submitted, Approved, Denied).
- Detail drawer with Wellpoint form preview, history, digital signatures.

### 3.8 Case Conference
- `CaseConferenceCalendar`: Agenda/Month switcher; integration with ICS download.
- `CaseConferenceDetail`: Agenda, attendees, transcript upload, AI summary viewer with edit controls.

### 3.9 Expense Management
- `ExpenseForm`: photo capture widget (uses device camera), amount validation, client selector.
- `ExpenseApprovalQueue`: Manager/Admin view with bulk approve/deny.

### 3.10 Resource Center & Mira
- `ResourceSearchScreen`: filters, map view for geographic resources (if allowed).
- `MiraChat`: chat UI with conversation history per user, quick suggestion chips, reference list of surfaced resources.

### 3.11 Notifications & Inbox
- `NotificationInbox`: grouped by category (Urgent, Tasks, FYI). Supports swiping to acknowledge (mobile) or quick actions (desktop).
- Emergency notifications pinned until acknowledged; includes confirm button.

### 3.12 Staff Directory
- `DirectoryList`: search by name, role, region. Profile cards show contact options respecting allowed channels.

## 4. Component Patterns
- `RoleAwareWidget`: Accepts `allowedRoles`, `requireAssignment`, `fallback` widget.
- `ScopedClientGuard`: Ensures client is within user scope before rendering child tree.
- `AuditAwareActionButton`: Wraps actions requiring confirmation and logs metadata (reason, signature).
- `SyncStatusBadge`: Displays local draft, syncing, conflict, or synced status.
- `EmergencyBanner`: Global top banner triggered when emergency mode active.

## 5. Offline & Sync UX
- Global connectivity indicator with retry/backoff visualization.
- Draft lists (enrollments, services) accessible from Dashboard; sync triggered manually or automatically.
- Conflict resolution dialog showing server vs local values with merge assistance.

## 6. Theming & Branding
- Primary palette: accessible blues/teals aligned with Anything Helps brand; dark mode supported.
- Typography: Google Fonts `Source Sans Pro`; dynamic scaling per UserSettings.
- Iconography: Material Symbols; custom icons for FCS programs (Housing, Employment).

## 7. Security & Privacy Prompts
- PHI disclosure modals when exporting or sharing data.
- Session timeout warnings with countdown, option to extend.
- Visual indicator for independent contractor compliance (e.g., badge if secondary income proof missing).

## 8. Testing Requirements
- Golden tests for major screens across breakpoints.
- Widget tests for RoleAwareWidget logic.
- Integration tests for offline sync flows (mock storage + network).
- Accessibility audits using Flutter's semantics tester.

## 9. References
- [Architecture](ARCHITECTURE.md)
- [API Reference](API.md)
- [Workflows](WORKFLOWS.md)
- [Security Guidelines](SECURITY.md)
