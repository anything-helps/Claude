# Pathfinders Client Management — System Architecture

_Last updated: 2025-01-10_

## 1. Purpose
This document defines the production architecture for the **Pathfinders Client Management** platform, a HIPAA-compliant, multi-tenant solution for Washington State Foundational Community Supports (FCS) providers. It translates the authoritative specification into deployable components, integrations, and operational guardrails.

## 2. Implementation Rules & Assumptions
1. **Primary data store**: Cloud SQL for PostgreSQL 15 with CMEK-backed storage. Firestore (Native mode) is reserved for immutable audit/event streams requiring high write throughput.
2. **Deployment model**: All compute workloads run on Cloud Run (fully managed). Workloads requiring persistent connections (e.g., ProviderOne polling) use Cloud Run jobs triggered by Cloud Scheduler.
3. **Secrets**: Stored exclusively in Google Secret Manager with automatic rotation policies (90 days max).
4. **Tenant isolation**: Enforced through tenant_id scoping at the database, service, cache, and storage layers. No shared buckets or queues without tenant metadata.
5. **AI processing**: Gemini models are invoked via Google AI Studio with PHI-safe prompts. Only minimum necessary data leaves the platform.
6. **Network access**: All external API calls originate from a private VPC with Serverless VPC Access. Egress is restricted via Cloud NAT and firewall rules.
7. **Regions**: Primary region `us-west2` (Los Angeles) with cross-region read replicas in `us-west1` (Oregon) for disaster recovery.
8. **Log retention**: Audit logs retained for 10 years, operational logs for 2 years, analytics aggregates for 7 years.
9. **Realtime updates**: Delivered via WebSockets using Firebase Cloud Messaging (FCM) topics scoped by tenant and user role.
10. **Infrastructure as Code**: Terraform (in `infrastructure/terraform`) is the single source of truth for provisioning and IAM policies.

## 3. High-Level Component Map

| Layer | Services | Key Technologies |
| --- | --- | --- |
| Presentation | Flutter apps (mobile, desktop, web) | Flutter 3.x, Riverpod, Retrofit, RoleAwareWidget pattern |
| API & BFF | RESTful API service, GraphQL gateway (read-optimized), WebSocket notification hub | Node.js 20, NestJS, Express, Apollo Server, OpenAPI 3 |
| Workers | Background processors for ETL, Wellpoint, ProviderOne, transcription, analytics | Node.js 20, BullMQ, Cloud Tasks, Pub/Sub |
| Data | Relational storage, document storage, audit/event store, cache | Cloud SQL (Postgres), Cloud Storage, Firestore, Memorystore (Redis) |
| AI & ML | Gemini prompt orchestration, transcription, NLP pipelines | Gemini API, Vertex AI Workbench, Speech-to-Text |
| Integration | ProviderOne, Wellpoint, 211, Telephony, Video, Email ingress | Secure REST/SOAP clients, Pub/Sub connectors, Workflows |
| Observability | Logging, tracing, metrics, alerting | Cloud Logging, Cloud Trace, Cloud Monitoring, Error Reporting |

## 4. Services & Responsibilities

### 4.1 API Service (`backend/api`)
- Exposes versioned REST endpoints (`/v1/...`).
- Validates Google OAuth tokens, issues platform JWTs with tenant and role claims.
- Enforces RBAC and scope checks for every request.
- Handles multi-tenant query rewriting and row-level security (Prisma + custom guards).
- Generates Enrollment PDFs, Stability Plans, and claim payloads.

### 4.2 Worker Service (`backend/workers`)
- Executes long-running or asynchronous jobs (e.g., Wellpoint submissions, ProviderOne eligibility checks).
- Processes voicemail/audio transcription and email ingestion pipelines.
- Handles retry/backoff strategies defined per integration.

### 4.3 Integration Adapters (`backend/integrations`)
- Wellpoint connector: SOAP/REST hybrid with SLA tracking and response parsing.
- ProviderOne connector: OAuth2 + REST polling.
- Telephony webhook handler: verifies call signatures, stores media in Cloud Storage, triggers transcription queue.
- Secure email ingress: Cloud Functions triggered by Pub/Sub (Gmail routing) to parse and validate structured service reports.

### 4.4 Realtime Notification Hub
- Publishes notifications via Pub/Sub topics -> Cloud Functions -> FCM.
- Supports digest aggregation (daily/weekly) enforced by OrgConfig and UserSettings.

### 4.5 AI Orchestration Service (`backend/services/ai`)
- Standardizes prompts for Gemini (Mira assistant).
- Applies PHI minimization, redaction, and role-based context injection.
- Maintains prompt/response audit trail with sanitized storage.

## 5. Data Flow Overview

1. **Authentication**: Flutter app initiates Google OAuth → backend validates domain → issues JWT + refresh token stored in Redis with session metadata.
2. **Client Enrollment**: Case Manager submits enrollment → API writes to Cloud SQL → generates PDF via Cloud Run job → stores PDF in tenant-specific Cloud Storage bucket → Document metadata saved to database.
3. **Eligibility Check**: Enrollment triggers ProviderOne task via Cloud Tasks → Worker fetches eligibility → updates Client and ClientFCSAssessment → sends notifications → logs request/response in Firestore audit store.
4. **Service Reporting**:
   - In-app: Data saved via API → queued for Wellpoint submission.
   - Voicemail: Telephony provider posts media → Worker transcribes → Service Draft created.
   - Email: Secure email ingested → validated → Service Draft created.
5. **Claim Submission**: When ready, Worker submits to Wellpoint → updates Service → creates WellpointReminder entries → logs API interactions.
6. **Analytics**: Nightly ETL job aggregates metrics into BigQuery (denormalized) for dashboards; sensitive fields anonymized.
7. **Notifications**: Events written to `EventLog` table → Pub/Sub → Notification service → FCM/email/SMS.

## 6. Multi-Tenancy & RBAC Enforcement
- All tables contain `tenant_id` with composite indexes for common queries.
- API enforces `tenant_id` scoping by injecting Prisma middleware that rejects cross-tenant access.
- Row Level Security (RLS) policies in PostgreSQL enforce tenant isolation at the database layer.
- Role guard pipeline:
  1. Decode JWT → evaluate roles.
  2. Load User Settings & OrgConfig caches (Memorystore) with TTL 5 minutes.
  3. Evaluate policy using Open Policy Agent (OPA) embedded via WASM for complex rules.

## 7. Storage Architecture
- **Cloud SQL**: Primary OLTP database with point-in-time recovery (7-day window) and automated backups encrypted via CMEK.
- **Cloud Storage**: Tenant-specific buckets (`pathfinders-{tenant_id}`) with bucket-level ACL and object lifecycle policies (cold storage after 7 years).
- **Firestore**: Stores append-only audit logs (`AuditLog`, `APIRequestLog`) and notification events for high write throughput.
- **BigQuery**: Houses aggregated analytics datasets with row-level security per tenant.
- **Memorystore (Redis)**: Caches session tokens, OrgConfig snapshots, rate limiting counters.
- **Cloud KMS**: Manages encryption keys for database, storage, and application-level field encryption (SSN, transcripts).

## 8. Integrations & External Connectivity

| Integration | Purpose | Security Controls | Failure Handling |
| --- | --- | --- | --- |
| Google OAuth | Authentication | Domain restriction, OAuth scopes limited | Retry with exponential backoff; lockout after 5 failures |
| ProviderOne | Eligibility | Mutual TLS, signed payloads, minimal PHI | Retries via Cloud Tasks, manual override queue |
| Wellpoint | Claims, assessments, ETR | Mutual TLS, IP allowlist, payload hashing | SLA monitoring via WellpointReminder, auto-escalation |
| Telephony Provider | Voicemail intake | Signed webhooks, caller ID verification | Reject unknown numbers, notify provider |
| Secure Email | Service intake | S/MIME, DMARC enforcement | Bounce back to sender with guidance |
| Calendar/ICS | Scheduling | Tokenized ICS feeds per user | Revoke tokens on role change |
| 211 / Resource APIs | Resource lookup | API key per tenant, caching | Graceful degradation, display stale data notice |
| Video Conferencing | Case conferences | OAuth app per tenant, meeting tokenization | Fallback to dial-in info |
| Stedi (EDI) | EDI claim transport | Signed EDI files, SFTP over VPN | Automatic retransmit on failure |

## 9. Logging, Monitoring, and Auditing
- **Audit Logging**: All CRUD operations on PHI entities write to Firestore `AuditLog` with before/after diffs and user metadata. Logs are immutable.
- **APIRequestLog**: Captured in Firestore with sanitized headers/bodies and correlation IDs.
- **Operational Logs**: Cloud Logging sinks to BigQuery + Cloud Storage (immutable) with retention policies.
- **Tracing**: Cloud Trace instrumentation via OpenTelemetry (NestJS plugin) for distributed tracing.
- **Metrics**: Cloud Monitoring dashboards for latency, error rates, background job success, SLA timers.
- **Alerting**: PagerDuty integration for P1/P2 incidents; email/SMS for lower severity.

## 10. Security Controls
- Zero Trust networking with IAM-based access for developers (no static credentials).
- Mandatory MFA via Google Workspace for all users.
- Field-level encryption for `Client.ssn`, `Client.provider_one_number`, digital signatures.
- Digital signature verification using ECDSA keys stored in Cloud KMS.
- Data Loss Prevention (DLP) scans on document uploads before making accessible.
- Automatic inactivity lock: 30 days without login triggers account suspension pending review.

## 11. Disaster Recovery & Business Continuity
- Cross-region replicas for Cloud SQL with failover plan validated quarterly.
- Daily encrypted backups stored for 35 days; monthly backups archived for 7 years.
- Runbooks for Wellpoint/ProviderOne outages with manual submission process.
- Incident response tabletop exercises every 6 months.
- Emergency mode operations supported via OrgConfig-controlled workflows.

## 12. Environment Strategy
- **Environments**: `dev`, `qa`, `uat`, `prod` with isolated GCP projects.
- **Data separation**: No PHI in lower environments; use synthetic data sets.
- **CI/CD**: Cloud Build pipelines with security scans (Snyk, Trivy), linting, tests, policy checks.
- **Release cadence**: Bi-weekly with blue/green deployments on Cloud Run.

## 13. Future Extensions
- Evaluate Vertex AI Search for advanced resource discovery.
- Expand analytics to predictive modeling (risk stratification) once regulatory approval obtained.
- Support HL7 FHIR-based integrations for broader EHR interoperability.

## 14. References
- [Security Guidelines](SECURITY.md)
- [Database Schema](DATABASE.md)
- [API Reference](API.md)
- [Workflow Playbooks](WORKFLOWS.md)
