# Pathfinders Client Management System - Architecture

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture Principles](#architecture-principles)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Data Architecture](#data-architecture)
6. [Security Architecture](#security-architecture)
7. [Integration Architecture](#integration-architecture)
8. [AI Integration](#ai-integration)
9. [Multi-Tenant Architecture](#multi-tenant-architecture)
10. [Scalability and Performance](#scalability-and-performance)
11. [Deployment Architecture](#deployment-architecture)

## System Overview

Pathfinders is an enterprise-grade, HIPAA-compliant, multi-tenant client management system designed specifically for Washington State Foundational Community Supports (FCS) providers. The system consolidates enrollment, eligibility verification, service documentation, claims management, and analytics into a unified platform.

### Key Goals
- **Reduce Administrative Burden**: 20-40% reduction in documentation time
- **Increase Revenue Capture**: Streamlined claims submission and tracking
- **Improve Service Quality**: AI-assisted documentation and resource guidance
- **Ensure Compliance**: HIPAA-compliant with comprehensive audit trails
- **Support Scale**: Multi-tenant architecture supporting multiple organizations

## Architecture Principles

### 1. Security First
- All PHI/PII encrypted at rest (KMS) and in transit (TLS 1.2+)
- Zero-trust security model with strict RBAC
- Immutable audit logs for all sensitive operations
- Server-side enforcement of all business rules

### 2. Multi-Tenant Isolation
- Complete data isolation between tenants
- Shared infrastructure with logical separation
- Tenant-specific configuration and customization
- Row-level security in database queries

### 3. Mobile-First Design
- Responsive UI across mobile, tablet, and desktop
- Offline-first capabilities with automatic sync
- Touch-optimized interfaces with 44px minimum targets
- Progressive Web App (PWA) support

### 4. API-Driven Architecture
- RESTful APIs with OpenAPI/Swagger documentation
- Versioned APIs for backward compatibility
- Rate limiting and request throttling
- Comprehensive error handling and logging

### 5. Scalability and Reliability
- Horizontally scalable microservices
- Managed cloud services for operational simplicity
- Auto-scaling based on load
- 99.9% uptime SLA target

### 6. Observability
- Structured logging with correlation IDs
- Distributed tracing for request flows
- Real-time monitoring and alerting
- Comprehensive audit trails

## Technology Stack

### Frontend Stack

**Framework**: Flutter 3.x with Dart 3.x
- Cross-platform support (iOS, Android, Web, Desktop)
- Rich widget ecosystem
- Hot reload for rapid development
- Native performance

**State Management**: Provider pattern with ChangeNotifier
- Predictable state updates
- Scoped state management
- Easy testing and debugging

**Local Storage**:
- Hive for structured data (encrypted)
- Secure Storage for sensitive credentials
- SQLite for offline-first data sync

**Key Packages**:
- `http` / `dio` for API communication
- `provider` for state management
- `flutter_secure_storage` for credentials
- `hive` for local database
- `google_sign_in` for OAuth
- `pdf` for document generation
- `camera` for image capture
- `audio_recorder` for voicemail

### Backend Stack

**Runtime**: Node.js 18+ with TypeScript 5.x
- Type safety with TypeScript
- Async/await for clean async code
- Rich npm ecosystem
- Performance and scalability

**Framework**: Express.js or Fastify
- Lightweight and flexible
- Extensive middleware ecosystem
- RESTful API design

**Database**: PostgreSQL 14+ (Cloud SQL)
- ACID compliance
- JSON support for flexible schemas
- Full-text search capabilities
- PostGIS for geographic queries

**ORM**: Prisma or TypeORM
- Type-safe database access
- Migration management
- Query builder with IntelliSense

**Caching**: Redis (Cloud Memorystore)
- Session storage
- API response caching
- Rate limiting
- Real-time pub/sub

**Message Queue**: Google Cloud Pub/Sub
- Asynchronous job processing
- Event-driven workflows
- Reliable message delivery

**Storage**: Google Cloud Storage
- Document and media storage
- Versioning support
- Encryption at rest
- CDN integration

**AI Integration**: Google Gemini API
- Natural language processing
- Transcription services
- Document generation
- Resource recommendations

### Infrastructure Stack

**Cloud Platform**: Google Cloud Platform
- Managed services for reliability
- Global infrastructure
- Security and compliance
- Cost optimization

**Compute**:
- Cloud Run (serverless containers) for API
- Cloud Functions for event handlers
- GKE (optional) for complex orchestration

**Networking**:
- Cloud Load Balancing
- Cloud CDN for static assets
- Cloud Armor for DDoS protection
- VPC for network isolation

**Security**:
- Identity and Access Management (IAM)
- Secret Manager for credentials
- Cloud KMS for encryption keys
- Security Command Center

**Monitoring**:
- Cloud Logging
- Cloud Monitoring
- Cloud Trace
- Error Reporting

**CI/CD**:
- Cloud Build
- Artifact Registry
- Cloud Deploy
- GitHub Actions (optional)

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │  Mobile  │  │  Tablet  │  │   Web    │  │ Desktop  │      │
│  │(iOS/And) │  │  (iPad)  │  │ Browser  │  │(Win/Mac) │      │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘      │
└───────┼─────────────┼─────────────┼─────────────┼──────────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │      Cloud Load Balancer          │
        │         (TLS Termination)         │
        └─────────────────┬─────────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │         API Gateway               │
        │  (Authentication, Rate Limiting)  │
        └─────────────────┬─────────────────┘
                          │
        ┌─────────────────┴─────────────────────────────────┐
        │                 Application Layer                  │
        │                                                    │
        │  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
        │  │   Auth   │ │   Core   │ │Workflow  │         │
        │  │ Service  │ │   API    │ │ Engine   │         │
        │  └──────────┘ └──────────┘ └──────────┘         │
        │                                                    │
        │  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
        │  │Integration│ │   AI     │ │Analytics │         │
        │  │  Service  │ │ Service  │ │ Service  │         │
        │  └──────────┘ └──────────┘ └──────────┘         │
        └─────────────────┬─────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────────────────────┐
        │              Data & Storage Layer                  │
        │                                                    │
        │  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
        │  │PostgreSQL│ │  Redis   │ │   GCS    │         │
        │  │(CloudSQL)│ │  Cache   │ │(Storage) │         │
        │  └──────────┘ └──────────┘ └──────────┘         │
        └────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────────────────────┐
        │          External Integrations                     │
        │                                                    │
        │  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
        │  │ProviderOne│ │Wellpoint │ │  Gemini  │         │
        │  │Eligibility│ │  Claims  │ │    AI    │         │
        │  └──────────┘ └──────────┘ └──────────┘         │
        │                                                    │
        │  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
        │  │Telephony │ │  Email   │ │   211    │         │
        │  │Voicemail │ │ Gateway  │ │Resources │         │
        │  └──────────┘ └──────────┘ └──────────┘         │
        └────────────────────────────────────────────────────┘
```

### Microservices Architecture

#### 1. Auth Service
**Responsibilities**:
- Google OAuth integration
- JWT token generation and validation
- Session management
- Role-based access control (RBAC)
- Multi-tenant user isolation

**APIs**:
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout
- GET /auth/user
- POST /auth/verify

#### 2. Core API Service
**Responsibilities**:
- Client CRUD operations
- Service/claim management
- Document management
- User and team management
- Configuration management

**Key Endpoints**:
- /api/v1/clients
- /api/v1/services
- /api/v1/documents
- /api/v1/users
- /api/v1/teams
- /api/v1/discussions
- /api/v1/assessments

#### 3. Workflow Engine
**Responsibilities**:
- Enrollment workflows
- Intake form processing
- ETR (Exception to Rule) automation
- Service report approval flows
- Duplicate resolution workflows
- Contact attempt tracking

**Features**:
- State machine for workflow states
- Event-driven transitions
- Configurable approval chains
- Automatic notifications

#### 4. Integration Service
**Responsibilities**:
- ProviderOne eligibility checks
- Wellpoint API interactions
- EDI transaction processing
- Telephony integration
- Email parsing and routing
- 211 resource API queries

**Patterns**:
- Circuit breaker for resilience
- Exponential backoff for retries
- Request/response logging in APIRequestLog
- Webhook handling for async responses

#### 5. AI Service
**Responsibilities**:
- Voicemail transcription
- Progress note generation
- Stability plan creation
- Meeting summarization
- Resource recommendations
- Document classification

**Integration**:
- Google Gemini API
- Prompt engineering and management
- Response validation and sanitization
- Context management for conversations

#### 6. Analytics Service
**Responsibilities**:
- Real-time metrics calculation
- Dashboard data aggregation
- Report generation
- Success metrics tracking
- Compliance reporting

**Capabilities**:
- Time-series data aggregation
- Tenant-level and cross-tenant analytics
- Scheduled report generation
- Export to various formats (PDF, Excel, CSV)

### Data Flow Patterns

#### Service Submission Flow
```
Mobile App → API Gateway → Auth Check → Core API
                                           ↓
                                    Validate Service
                                           ↓
                           ┌───────────────┴───────────────┐
                           ↓                               ↓
                    Check Duplicates              Check Authorization
                           ↓                               ↓
                     Save to DB                    Update Units
                           ↓                               ↓
                    Trigger Workflow              Publish Event
                           ↓                               ↓
                    Send Notifications            AI Service (note gen)
```

#### Eligibility Verification Flow
```
Enrollment Form Submit → API Gateway → Auth Check
                                           ↓
                                    Save Client Data
                                           ↓
                                    Async Job Queue
                                           ↓
                                Integration Service
                                           ↓
                                  ProviderOne API
                                           ↓
                                  ┌────────┴────────┐
                                  ↓                 ↓
                            Success          Error/Retry
                                  ↓                 ↓
                        Update Client        Backoff Queue
                                  ↓
                          Send Notification
```

## Data Architecture

### Database Design Principles

1. **Multi-Tenant Isolation**: Every table includes `tenant_id` for row-level security
2. **Audit Trail**: All tables include `created_at`, `created_by`, `updated_at`, `updated_by`
3. **Soft Deletes**: Use `deleted_at` for recoverable deletions
4. **Encryption**: Sensitive fields (SSN, PHI) encrypted at application layer
5. **Indexing**: Strategic indexes on foreign keys, tenant_id, and query patterns

### Core Schema Overview

```sql
-- Core Entities
tenants
users (with tenant_id)
teams (with tenant_id)
org_configs (per tenant)
user_settings (per user)

-- Client Management
clients (with tenant_id)
client_fcs_assessments
contact_attempts
stability_plans

-- Services and Claims
services (updates/claims with tenant_id)
etr_requests
expense_reimbursements

-- Communication
discussions (threaded notes)
documents (classified storage)
case_conferences

-- Resources and Support
resources
wellpoint_reminders

-- Audit and Logging
audit_logs
api_request_logs

-- Configuration
document_types
notification_templates
```

See [DATABASE.md](DATABASE.md) for complete schema definitions.

### Data Partitioning Strategy

**Horizontal Partitioning**:
- Large tables (services, documents, audit_logs) partitioned by month
- Improves query performance and archival

**Sharding** (Future):
- Tenant-based sharding for extreme scale
- Logical separation per tenant cluster

### Caching Strategy

**Redis Cache Layers**:
1. **Session Cache**:
   - User sessions and JWT tokens
   - TTL: 2-8 hours based on device

2. **API Response Cache**:
   - Client list queries
   - User directory
   - Configuration data
   - TTL: 5-15 minutes

3. **Computed Metrics**:
   - Dashboard aggregations
   - Analytics summaries
   - TTL: 1 hour

**Cache Invalidation**:
- Write-through for critical data
- Event-based invalidation via Pub/Sub
- TTL-based expiration for aggregations

## Security Architecture

### Authentication Flow

```
User → Google OAuth Login
  ↓
Verify Domain (OrgConfig.google_workspace_domains)
  ↓
Generate JWT with claims (user_id, tenant_id, roles)
  ↓
Return Access Token + Refresh Token
  ↓
Client stores tokens securely
  ↓
API requests include Authorization: Bearer <token>
  ↓
API Gateway validates JWT signature
  ↓
Extract tenant_id and roles from token
  ↓
Pass to application layer for RBAC checks
```

### Authorization Model (RBAC)

**Role Hierarchy**:
```
AHSystemAdmin (global)
  ↓
Administrator (tenant-wide)
  ↓
Manager (supervised scope)
  ↓
CaseManager (assigned clients)
  ↓
ServiceProvider (assigned clients, limited)
  ↓
Leadership (read-only metrics)
  ↓
Auditor (read-only audit)
```

**Permission Enforcement**:
- Every API call validates tenant_id from JWT
- Every query includes tenant_id filter (row-level security)
- Role permissions checked in middleware
- Client scope verified based on assignments

### Encryption Strategy

**Data at Rest**:
- Database: Cloud SQL automatic encryption
- Sensitive fields: Application-layer encryption with KMS
- Documents: Cloud Storage encryption with customer-managed keys
- Backups: Encrypted with separate keys

**Data in Transit**:
- TLS 1.2+ for all connections
- Certificate pinning in mobile apps
- HTTPS-only, no HTTP fallback
- API Gateway handles TLS termination

**Key Management**:
- Google Cloud KMS for key management
- Automatic key rotation (90 days)
- Separate keys per tenant (optional for compliance)
- Hardware Security Modules (HSM) backing

### Audit Logging

**What to Log**:
- All authentication attempts
- All data access to PHI/PII
- All data modifications
- All external API calls
- All role/permission changes
- All configuration changes

**Log Structure**:
```json
{
  "timestamp": "2025-01-10T12:34:56Z",
  "log_id": "uuid",
  "tenant_id": "uuid",
  "user_id": "uuid",
  "action": "CLIENT_VIEW",
  "entity_type": "Client",
  "entity_id": "uuid",
  "ip_address": "192.168.1.1",
  "user_agent": "Mozilla/5.0...",
  "request_id": "correlation-id",
  "result": "SUCCESS",
  "changes": {"field": "old_value -> new_value"}
}
```

**Retention**:
- Active logs: 90 days in Cloud SQL
- Archive: 7 years in Cloud Storage (HIPAA requirement)
- Immutable: Write-once, no updates or deletes

## Integration Architecture

### ProviderOne Integration

**Purpose**: Real-time Medicaid eligibility verification

**Protocol**: REST API over HTTPS

**Flow**:
1. Client enrollment triggers eligibility check
2. Integration service calls ProviderOne API
3. Handle outcomes: Eligible, Ineligible, Inactive, Not Found
4. Update client.eligibility_status
5. Log full request/response in APIRequestLog
6. Notify case manager of result

**Error Handling**:
- Exponential backoff: 2s, 4s, 8s, 16s (max 4 retries)
- Circuit breaker if API down
- Allow enrollment to proceed with "Pending" status
- Async retry for transient failures

### Wellpoint Integration

**Purpose**: FCS assessment submission and claims management

**Protocol**: REST API + Excel file processing

**Workflows**:
1. **Auto-Assessment Submission**:
   - Triggered when client becomes eligible
   - Submit ClientFCSAssessment via API
   - Store confirmation_number
   - Track submission status

2. **Claim Submission**:
   - Service approved → Submit to Wellpoint API
   - Track claim status (Submitted, Paid, Denied, Rejected)
   - Update service.claim_status on callback

3. **Excel Processor**:
   - Org Admin uploads Wellpoint response Excel
   - Parse rows, match by confirmation_number
   - Update assessments and client auth data
   - Generate notifications

**SLA Tracking**:
- WellpointReminder created for each submission
- Configurable due dates per submission type (OrgConfig)
- Notifications before SLA expiration

### Gemini AI Integration

**Purpose**: AI-powered assistance throughout workflows

**Use Cases**:
1. **Transcription**: Convert voicemail/audio to text
2. **Progress Notes**: Generate compliant notes from free-form text
3. **Stability Plans**: Create person-centered plans from intake data
4. **Meeting Summaries**: Summarize case conferences and extract action items
5. **Resource Recommendations**: Suggest relevant resources for client needs
6. **Document Classification**: Auto-classify uploaded documents

**Integration Pattern**:
```
User Input → AI Service → Gemini API
                ↓
        Structured Prompt Engineering
                ↓
        Gemini Response
                ↓
        Validation & Sanitization
                ↓
        Return to User for Review/Edit
```

**Prompt Management**:
- Version-controlled prompt templates
- Context injection (client data, org config)
- Response parsing and validation
- Human-in-the-loop for all outputs

### Telephony Integration (Voicemail)

**Purpose**: Service report submission via voicemail

**Flow**:
1. Provider calls Service Mailbox number
2. System captures caller ID
3. Match phone number to User.phone_numbers
4. If matched:
   - Record voicemail
   - Transcribe via Gemini
   - Extract service fields
   - Create Service in Draft status
5. If not matched:
   - Reject call
   - Send SMS with guidance

**Security**:
- Phone number serves as digital signature
- Voicemail files stored encrypted
- Transcripts marked as source=Voicemail
- Full audit trail

### Email Integration (Service Reporting)

**Purpose**: Service report submission via email

**Flow**:
1. Provider emails to OrgConfig.email_reporting_address
2. Email gateway receives message
3. Validate sender is authenticated Workspace email
4. Parse email body for structured data
5. Extract service fields
6. Create Service in Draft status
7. Send confirmation email

**Security**:
- Only allow whitelisted sender domains
- DKIM/SPF validation
- Email-based digital signature tracking

### 211 Resource API

**Purpose**: Real-time resource recommendations

**Integration**:
- AI Resource Specialist (Mira) queries 211 API
- Filter by geography, category, availability
- Present results in-app
- Track usage for analytics

## AI Integration

### Gemini AI Service Architecture

**Core Capabilities**:
1. Natural Language Understanding
2. Text Generation
3. Audio Transcription
4. Document Summarization
5. Classification and Extraction

### AI Workflows

#### 1. Service Report Note Generation

**Input**:
- Free-form text or audio from provider
- Structured fields (date, time, location)
- Client context (stability plan, recent services)

**Processing**:
1. Transcribe audio if applicable
2. Combine transcript + structured fields
3. Generate compliant progress note using prompt:
   ```
   Generate a Medicaid-compliant progress note for FCS services.

   Required elements:
   - Use "the client" and provider role (no names)
   - Include: time, location, intervention, client response, next steps
   - Professional tone, person-centered language
   - HIPAA-compliant

   Context: {client_context}
   Service Date: {service_date}
   Duration: {duration}
   Location: {location}
   Provider Notes: {transcript}

   Generate compliant note:
   ```

**Output**:
- Editable compliant_note field
- Original transcript preserved
- Provider reviews and saves

#### 2. Stability Plan Creation

**Input**:
- Intake form responses
- Client goals and barriers
- Housing/employment status
- Risk factors and health needs

**Processing**:
1. Aggregate all intake data
2. Generate stability plan using prompt:
   ```
   Create a person-centered, trauma-informed stability plan.

   Use strengths-based, goal-oriented language.
   Address housing, employment, health, and social needs.
   Include concrete action steps and measurable goals.

   Client Profile:
   {client_data}

   Intake Responses:
   {intake_responses}

   Generate stability plan:
   ```

**Output**:
- Draft stability plan
- Case Manager reviews, edits, finalizes
- Shared with authorized providers

#### 3. Meeting Summarization

**Input**:
- Case conference transcript
- Attendee list
- Meeting type and agenda

**Processing**:
1. Transcribe meeting (if audio/video)
2. Summarize key points using Gemini
3. Extract action items
4. Identify attendance for fidelity tracking

**Output**:
- Meeting summary
- Action items list
- Attendance metrics

#### 4. Resource Recommendations (Mira)

**Input**:
- User query (e.g., "housing assistance in King County")
- Client profile (geography, needs)

**Processing**:
1. Parse query intent
2. Query 211 API or internal resources
3. Filter and rank results
4. Generate conversational response

**Output**:
- Recommended resources
- Contact information
- Eligibility criteria

### AI Service Implementation

**API Design**:
```typescript
POST /ai/transcribe
  Body: { audio_url: string }
  Response: { transcript: string }

POST /ai/generate-note
  Body: { transcript: string, structured_data: object }
  Response: { compliant_note: string }

POST /ai/stability-plan
  Body: { client_id: string, intake_data: object }
  Response: { stability_plan: string }

POST /ai/summarize-meeting
  Body: { transcript: string, metadata: object }
  Response: { summary: string, action_items: array }

POST /ai/resource-query
  Body: { query: string, client_context: object }
  Response: { resources: array, response: string }
```

**Rate Limiting**:
- Per-tenant quotas
- Per-user rate limits
- Graceful degradation if quota exceeded

**Cost Management**:
- Token usage tracking
- Response caching for common queries
- Prompt optimization to minimize tokens

## Multi-Tenant Architecture

### Tenant Isolation

**Data Isolation**:
- Every database row includes tenant_id
- All queries automatically filter by tenant_id
- Database views with row-level security
- No cross-tenant data leakage

**Resource Isolation**:
- Logical separation (shared infrastructure)
- Tenant-specific buckets in Cloud Storage
- Namespaced cache keys (tenant_id prefix)
- Separate Pub/Sub topics per tenant (optional)

**Configuration Isolation**:
- OrgConfig table with tenant-specific settings
- Feature flags per tenant
- Notification preferences per tenant
- Integration credentials per tenant (in Secret Manager)

### Tenant Onboarding

**Process**:
1. AHSystemAdmin creates Tenant record
2. Configure OrgConfig (domains, programs, limits)
3. Create first Administrator user
4. Administrator invites team members
5. Users authenticate via Google Workspace
6. System validates domain matches OrgConfig

**Initial Setup**:
- Configure Wellpoint integration
- Set up voicemail and email reporting
- Define document types and workflows
- Configure notification preferences
- Set caseload limits and rules

### Cross-Tenant Features

**Provider Switches**:
- ROI-based data sharing
- Explicit authorization required
- Audit-logged data access
- ClientFCSAssessment tracking

**System Administration**:
- AHSystemAdmin can access all tenants
- Read-only monitoring dashboards
- Platform-level configuration
- Global feature toggles

## Scalability and Performance

### Horizontal Scaling

**Stateless Services**:
- All application services are stateless
- Session state in Redis, not in-memory
- Can add/remove instances dynamically
- Cloud Run auto-scaling or GKE HPA

**Database Scaling**:
- Cloud SQL read replicas for read-heavy queries
- Connection pooling (PgBouncer)
- Query optimization and indexing
- Partitioning for large tables

**Storage Scaling**:
- Cloud Storage scales automatically
- CDN for document delivery
- Multi-region replication for disaster recovery

### Performance Optimization

**Frontend**:
- Code splitting and lazy loading
- Image optimization and compression
- Local caching with Hive
- Optimistic UI updates

**Backend**:
- Response caching in Redis
- Database query optimization
- Batch operations for bulk updates
- Async processing for non-critical tasks

**API**:
- Pagination for list endpoints (default 50, max 500)
- Field selection (sparse fieldsets)
- Compression (gzip/brotli)
- HTTP/2 for multiplexing

### Performance Targets

- **API Response Time**: p95 < 500ms
- **Page Load Time**: p95 < 2s on 3G
- **Time to Interactive**: < 3s on mobile
- **Database Query Time**: p95 < 100ms
- **Document Upload**: < 10s for 10MB file

## Deployment Architecture

### Environment Strategy

**Environments**:
1. **Development**: Local development, ephemeral Cloud Run instances
2. **Staging**: Pre-production environment, mirrors production
3. **Production**: Live system serving all tenants

**Infrastructure as Code**:
- Terraform for all GCP resources
- Version-controlled in git
- Automated provisioning and updates
- Environment-specific variable files

### CI/CD Pipeline

**Build Pipeline** (Cloud Build or GitHub Actions):
```
Code Push → Lint & Format → Unit Tests → Build
                                            ↓
                                   Integration Tests
                                            ↓
                                   Security Scan
                                            ↓
                                   Build Container
                                            ↓
                                   Push to Artifact Registry
                                            ↓
                                   Deploy to Staging
                                            ↓
                                   Smoke Tests
                                            ↓
                                   Manual Approval
                                            ↓
                                   Deploy to Production
                                            ↓
                                   Post-Deploy Verification
```

**Deployment Strategy**:
- Blue-Green deployments for zero-downtime
- Canary releases for gradual rollout
- Automatic rollback on health check failure
- Database migrations run before deployment

### Monitoring and Alerting

**Metrics**:
- Request rate, error rate, latency (RED metrics)
- CPU, memory, disk usage (USE metrics)
- Custom business metrics (enrollments, claims, etc.)

**Logging**:
- Structured JSON logs
- Centralized in Cloud Logging
- Correlation IDs for request tracing
- Log-based metrics and alerts

**Alerts**:
- Error rate > 5% for 5 minutes
- Response time p95 > 1s for 5 minutes
- External API failures
- Database connection pool exhaustion
- Security events (repeated auth failures)

**Dashboards**:
- System health overview
- Per-tenant metrics
- External integration status
- Cost and usage tracking

### Disaster Recovery

**Backup Strategy**:
- Database: Automated daily backups (7-day retention)
- Database: Transaction logs for point-in-time recovery
- Documents: Versioned in Cloud Storage
- Configuration: Version-controlled in git

**Recovery Targets**:
- **RPO** (Recovery Point Objective): < 1 hour
- **RTO** (Recovery Time Objective): < 4 hours
- **MTTR** (Mean Time To Recovery): < 2 hours

**DR Plan**:
- Regular backup testing
- Documented recovery procedures
- Failover to secondary region (if multi-region)
- Communication plan for stakeholders

---

## Appendix

### Key Design Decisions

1. **Why Flutter?**
   - True cross-platform support (one codebase)
   - Native performance
   - Rich UI components
   - Strong community and Google backing

2. **Why PostgreSQL?**
   - ACID compliance for financial data
   - Rich data types (JSON, arrays, geospatial)
   - Mature tooling and ecosystem
   - Managed service (Cloud SQL) for operations

3. **Why Cloud Run?**
   - Fully managed (no server management)
   - Auto-scaling with scale-to-zero
   - Pay-per-use pricing model
   - Fast cold starts with HTTP/2

4. **Why Gemini?**
   - Google ecosystem integration
   - Strong language understanding
   - Multimodal capabilities
   - Cost-effective for use case

### Future Enhancements

1. **Advanced Analytics**:
   - Machine learning for churn prediction
   - Anomaly detection for fraud/compliance
   - Predictive caseload balancing

2. **Enhanced AI Features**:
   - Voice-based UI interactions
   - Multilingual support
   - Real-time translation
   - Smart scheduling and reminders

3. **Expanded Integrations**:
   - EHR systems (Epic, Cerner)
   - State HMIS systems
   - Benefits enrollment platforms
   - Transportation services

4. **Platform Features**:
   - White-label support
   - API marketplace for partners
   - Third-party app ecosystem
   - Advanced workflow builder

---

**Document Version**: 1.0
**Last Updated**: 2025-01-10
**Maintained By**: Engineering Team
