# Pathfinders Client Management System - Database Schema

## Table of Contents
1. [Schema Overview](#schema-overview)
2. [Multi-Tenant Tables](#multi-tenant-tables)
3. [Client Management](#client-management)
4. [Service and Claims](#service-and-claims)
5. [Communication and Collaboration](#communication-and-collaboration)
6. [Configuration and Settings](#configuration-and-settings)
7. [Audit and Logging](#audit-and-logging)
8. [Indexes and Performance](#indexes-and-performance)
9. [Data Migration](#data-migration)

## Schema Overview

### Design Principles

1. **Multi-Tenant Isolation**: Every table includes `tenant_id` for strict data isolation
2. **Audit Trail**: Standard fields: `created_at`, `created_by`, `updated_at`, `updated_by`
3. **Soft Deletes**: Use `deleted_at` timestamp for recoverable deletions
4. **Encryption**: Sensitive fields encrypted at application layer before storage
5. **Normalization**: 3NF for core data, denormalization for performance where needed

### Standard Field Pattern

All tables follow this pattern unless explicitly noted:

```sql
id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
created_by      UUID NOT NULL REFERENCES users(id),
updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_by      UUID NOT NULL REFERENCES users(id),
deleted_at      TIMESTAMP NULL
```

### Data Types

- **UUID**: All primary keys and foreign keys
- **TIMESTAMP**: All date/time fields with timezone
- **TEXT**: Variable-length strings (names, descriptions)
- **VARCHAR(n)**: Fixed-max strings (email, phone)
- **JSONB**: Semi-structured data (settings, metadata)
- **BYTEA**: Encrypted sensitive data
- **ENUM**: Enumerated types for status fields

---

## Multi-Tenant Tables

### 1. tenants

Core table for multi-tenant isolation.

```sql
CREATE TABLE tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(255) NOT NULL,
    contact_info        JSONB,
    workspace_domains   TEXT[],
    payment_tier        VARCHAR(50),
    active              BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMP NULL
);

CREATE INDEX idx_tenants_active ON tenants(active) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenants_workspace_domains ON tenants USING GIN(workspace_domains);
```

**Fields**:
- `workspace_domains`: Array of allowed Google Workspace domains for authentication
- `payment_tier`: Subscription level (basic, professional, enterprise)
- `contact_info`: JSONB with admin contact details

### 2. org_configs

Per-tenant configuration settings.

```sql
CREATE TABLE org_configs (
    tenant_id                                   UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    enabled_programs                            TEXT[] NOT NULL DEFAULT ARRAY['Housing', 'Employment'],
    google_workspace_domains                    TEXT[] NOT NULL,
    voicemail_number                            VARCHAR(20),
    voicemail_enabled                           BOOLEAN DEFAULT false,
    email_reporting_address                     VARCHAR(255),
    email_reporting_enabled                     BOOLEAN DEFAULT false,
    admin_reviews_services                      BOOLEAN DEFAULT true,
    require_digital_signature_for_services      BOOLEAN DEFAULT true,
    team_mode_enabled                           BOOLEAN DEFAULT false,
    client_max_per_case_manager                 INTEGER DEFAULT 8,
    fcs_service_limits                          JSONB NOT NULL DEFAULT '{
        "default_units_per_6_months_per_program": 30,
        "one_billable_service_per_client_per_program_per_day": true
    }',
    contact_attempt_threshold                   INTEGER DEFAULT 4,
    emergency_mode_enabled                      BOOLEAN DEFAULT false,
    emergency_regions_required                  BOOLEAN DEFAULT false,
    allowed_regions                             TEXT[],
    wellpoint_sla_definitions                   JSONB,
    notification_channels_allowed               TEXT[] DEFAULT ARRAY['email', 'sms', 'push'],
    notification_digest_options                 TEXT[] DEFAULT ARRAY['daily', 'weekly'],
    roi_form_urls                               JSONB,
    disenrollment_form_url                      VARCHAR(500),
    death_reporting_guidelines_url              VARCHAR(500),
    allowed_place_of_service                    TEXT[],
    document_type_taxonomy                      JSONB,
    allowed_document_types_risk_factor          TEXT[],
    allowed_document_types_health_need          TEXT[],
    logging_policies                            JSONB,
    claim_submission_rules                      JSONB DEFAULT '{
        "days_from_service_threshold": 7,
        "grace_period_days": 3,
        "deadlines": {}
    }',
    case_conference_schedule                    JSONB,
    independent_contractor_requirements_enforcement BOOLEAN DEFAULT false,
    created_at                                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_org_configs_tenant ON org_configs(tenant_id);
```

**Key JSONB Structures**:

```jsonb
// fcs_service_limits
{
  "default_units_per_6_months_per_program": 30,
  "one_billable_service_per_client_per_program_per_day": true
}

// wellpoint_sla_definitions
{
  "Initial Assessment": {"days": 14, "business_days": true},
  "Reauthorization": {"days": 30, "business_days": true},
  "ETR": {"days": 7, "business_days": true}
}

// claim_submission_rules
{
  "days_from_service_threshold": 7,
  "grace_period_days": 3,
  "deadlines": {
    "month_end_cutoff": 5,
    "authorization_window_days": 180
  }
}

// case_conference_schedule
{
  "BiMonthly": {"day": "Sunday", "time": "12:30", "timezone": "America/Los_Angeles"},
  "Weekly": {"day": "Monday", "time": "10:00", "timezone": "America/Los_Angeles"}
}
```

### 3. users

System users with authentication and role information.

```sql
CREATE TYPE user_role AS ENUM (
    'CaseManager',
    'ServiceProvider',
    'Administrator',
    'Manager',
    'Leadership',
    'Auditor',
    'AHSystemAdmin'
);

CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');

CREATE TABLE users (
    id                                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                           UUID REFERENCES tenants(id) ON DELETE CASCADE,
    email                               VARCHAR(255) NOT NULL UNIQUE,
    display_name                        VARCHAR(255) NOT NULL,
    roles                               user_role[] NOT NULL,
    status                              user_status NOT NULL DEFAULT 'active',
    phone_numbers                       VARCHAR(20)[],
    settings_id                         UUID REFERENCES user_settings(id),
    allowed_domains                     TEXT[],
    hipaa_training_completed            BOOLEAN DEFAULT false,
    baa_signed                          BOOLEAN DEFAULT false,
    secondary_income_proof_submitted    BOOLEAN DEFAULT false,
    last_login_at                       TIMESTAMP,
    created_at                          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at                          TIMESTAMP NULL
);

CREATE INDEX idx_users_tenant ON users(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_roles ON users USING GIN(roles);
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;
```

**Notes**:
- `tenant_id` is NULL only for AHSystemAdmin users
- `phone_numbers`: Array for voicemail verification
- `roles`: Array supports multiple concurrent roles
- `settings_id`: One-to-one with user_settings

### 4. teams

Groups of users for shared client access (when team_mode_enabled).

```sql
CREATE TABLE teams (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name                VARCHAR(255) NOT NULL,
    member_user_ids     UUID[] NOT NULL,
    active              BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          UUID NOT NULL REFERENCES users(id),
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by          UUID NOT NULL REFERENCES users(id),
    deleted_at          TIMESTAMP NULL
);

CREATE INDEX idx_teams_tenant ON teams(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_teams_members ON teams USING GIN(member_user_ids);
CREATE INDEX idx_teams_active ON teams(active) WHERE deleted_at IS NULL;
```

### 5. user_settings

Per-user preferences and notification settings.

```sql
CREATE TABLE user_settings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    font_size                   VARCHAR(20) DEFAULT 'medium',
    theme                       VARCHAR(20) DEFAULT 'system',
    default_dashboard_id        VARCHAR(50),
    notification_preferences    JSONB NOT NULL DEFAULT '{}',
    digest_frequency            VARCHAR(20) DEFAULT 'daily',
    synced_across_devices       BOOLEAN DEFAULT true,
    created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_settings_user ON user_settings(user_id);
```

**notification_preferences JSONB structure**:
```jsonb
{
  "eligibility_status_change": {
    "channels": ["email", "push"],
    "immediate": true
  },
  "service_duplicate_detected": {
    "channels": ["in-app", "email"],
    "immediate": false
  },
  "claim_status_change": {
    "channels": ["email"],
    "immediate": true
  },
  "etr_approval_needed": {
    "channels": ["email", "sms"],
    "immediate": true
  }
}
```

---

## Client Management

### 6. clients

Core client entity with demographics and program status.

```sql
CREATE TYPE client_status AS ENUM (
    'Onboarding', 'Active', 'Paperwork Hold', 'Inactive', 'Ineligible'
);

CREATE TYPE onboarding_status AS ENUM (
    'New Client', 'More PII Needed', 'Eligible', 'Enrollment Submitted',
    'Ready for Intake', 'Completed', 'Not Completed', 'Validate Health Need',
    'Validate Risk Factor', 'Validate Both', 'Provider Switch Required',
    'Medicaid Inactive', 'Medicaid Ineligible', 'Waitlist', 'Paperwork Submitted'
);

CREATE TYPE eligibility_status AS ENUM (
    'Unknown', 'Check ProviderOne', 'Eligible', 'Ineligible', 'Inactive',
    'Not Found', 'Pending Documentation'
);

CREATE TYPE housing_status AS ENUM (
    'Unknown', 'Unsheltered', 'Vehicle Resident', 'Sheltered', 'Treatment',
    'Institution', 'Unstably Housed', 'Housed', 'Other', 'New Lease',
    'Unhoused', 'Temporary Shelter', 'Permanent Housing'
);

CREATE TYPE employment_status AS ENUM (
    'Unemployed', 'Part-time', 'Full-time', 'Self-employed', 'Student',
    'Retired', 'Disabled', 'Other'
);

CREATE TYPE gender AS ENUM (
    'Male', 'Female', 'Non-binary', 'Transgender Male', 'Transgender Female',
    'Prefer not to say', 'Other'
);

CREATE TYPE race AS ENUM (
    'White', 'Black or African American', 'American Indian or Alaska Native',
    'Asian', 'Native Hawaiian or Pacific Islander', 'Multiple', 'Other',
    'Prefer not to say'
);

CREATE TYPE ethnicity AS ENUM (
    'Hispanic or Latino', 'Not Hispanic or Latino', 'Prefer not to say'
);

CREATE TYPE veteran_status AS ENUM (
    'Veteran', 'Active Duty', 'Not a Veteran', 'Prefer not to say'
);

CREATE TYPE immigration_status AS ENUM (
    'Citizen', 'Permanent Resident', 'Refugee', 'Asylee', 'Visa Holder',
    'Undocumented', 'Prefer not to say'
);

CREATE TABLE clients (
    id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

    -- Personal Information
    first_name                      VARCHAR(255) NOT NULL,
    middle_name                     VARCHAR(255),
    last_name                       VARCHAR(255) NOT NULL,
    full_name                       VARCHAR(500) GENERATED ALWAYS AS (
        first_name || COALESCE(' ' || middle_name, '') || ' ' || last_name
    ) STORED,
    alias                           TEXT,
    aliases                         TEXT[],
    date_of_birth                   DATE NOT NULL,
    ssn_encrypted                   BYTEA,  -- Encrypted SSN
    provider_one_number             VARCHAR(50),

    -- Contact Information
    phone_number                    VARCHAR(20),
    email_address                   VARCHAR(255),
    facebook_username               VARCHAR(255),

    -- Address
    street_address_1                VARCHAR(255),
    street_address_2                VARCHAR(255),
    city                            VARCHAR(100) NOT NULL,
    state                           VARCHAR(2) NOT NULL DEFAULT 'WA',
    zipcode                         VARCHAR(10) NOT NULL,
    county                          VARCHAR(100),
    regions                         TEXT[],

    -- Demographics
    gender                          gender,
    race                            race,
    ethnicity                       ethnicity,
    veteran_status                  veteran_status,
    immigration_status              immigration_status,

    -- Status Fields
    client_status                   client_status NOT NULL DEFAULT 'Onboarding',
    onboarding_status               onboarding_status,
    eligibility_status              eligibility_status DEFAULT 'Unknown',
    housing_status                  housing_status DEFAULT 'Unknown',
    housing_path                    TEXT,
    employment_status               employment_status DEFAULT 'Unemployed',

    -- Assignment
    assigned_case_manager_id        UUID REFERENCES users(id),
    assigned_team_id                UUID REFERENCES teams(id),
    case_manager_email              VARCHAR(255),  -- Cached
    case_manager_group              VARCHAR(100),
    case_workers                    UUID[],

    -- SH (Housing) Program
    sh_confirmation                 BOOLEAN,
    sh_enrollment_date              DATE,
    sh_auth_start                   DATE,
    sh_auth_end                     DATE,
    sh_reauth_count                 INTEGER DEFAULT 0,
    sh_claim_units_allocated        INTEGER,
    sh_claim_units_used             INTEGER DEFAULT 0,
    sh_claims_left                  INTEGER,

    -- SE (Employment) Program
    se_confirmation                 BOOLEAN,
    se_enrollment_date              DATE,
    se_auth_start                   DATE,
    se_auth_end                     DATE,
    se_reauth_count                 INTEGER DEFAULT 0,
    se_claim_units_allocated        INTEGER,
    se_claim_units_used             INTEGER DEFAULT 0,
    se_units_left                   INTEGER,

    -- Important Dates
    medicaid_review_date            DATE,
    paperwork_due_date              DATE,
    hold_date                       DATE,

    -- Other
    last_fcs_provider               VARCHAR(255),
    inactive_reason                 TEXT,
    etr_needed                      BOOLEAN DEFAULT false,
    tags                            TEXT[],
    stability_plan_id               UUID REFERENCES stability_plans(id),

    -- Standard Fields
    created_at                      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                      UUID NOT NULL REFERENCES users(id),
    updated_at                      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by                      UUID NOT NULL REFERENCES users(id),
    deleted_at                      TIMESTAMP NULL,

    CONSTRAINT check_case_manager_or_team CHECK (
        assigned_case_manager_id IS NOT NULL OR assigned_team_id IS NOT NULL
    )
);

CREATE INDEX idx_clients_tenant ON clients(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_case_manager ON clients(assigned_case_manager_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_team ON clients(assigned_team_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_status ON clients(client_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_eligibility ON clients(eligibility_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_provider_one ON clients(provider_one_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_clients_full_name ON clients(full_name);
CREATE INDEX idx_clients_tags ON clients USING GIN(tags);
CREATE INDEX idx_clients_regions ON clients USING GIN(regions);
```

**Computed Fields**:
- `sh_claims_left` and `se_units_left` can be computed views or updated via triggers
- `full_name` is a generated column for efficient searching

### 7. client_fcs_assessments

Authorization and assessment tracking for FCS programs.

```sql
CREATE TYPE assessment_direction AS ENUM ('Outgoing', 'Incoming');

CREATE TYPE assessment_type AS ENUM (
    'Initial Assessment', 'Reauthorization', 'Denial', 'Rejection', 'Waitlist',
    'FCS Provider Switch To', 'FCS Provider Switch From',
    'ETR Submitted', 'ETR Approved'
);

CREATE TYPE assessment_status AS ENUM (
    'Authorized', 'Rejected', 'Denied', 'Waitlist', 'Pending'
);

CREATE TABLE client_fcs_assessments (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    direction                   assessment_direction NOT NULL,
    type                        assessment_type NOT NULL,
    fcs_program                 VARCHAR(50) NOT NULL,  -- 'Housing' or 'Employment'
    confirmation_number         VARCHAR(100) UNIQUE,
    note                        TEXT,
    auth_period_start_date      DATE,
    auth_period_end_date        DATE,
    claim_units                 INTEGER,
    date_submitted              DATE,
    hold_date                   DATE,
    paperwork_due_date          DATE,
    status                      assessment_status,
    created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                  UUID NOT NULL REFERENCES users(id),
    updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by                  UUID NOT NULL REFERENCES users(id),
    deleted_at                  TIMESTAMP NULL
);

CREATE INDEX idx_assessments_tenant ON client_fcs_assessments(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_assessments_client ON client_fcs_assessments(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_assessments_confirmation ON client_fcs_assessments(confirmation_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_assessments_type ON client_fcs_assessments(type) WHERE deleted_at IS NULL;
CREATE INDEX idx_assessments_status ON client_fcs_assessments(status) WHERE deleted_at IS NULL;
```

### 8. contact_attempts

Track outreach attempts to clients.

```sql
CREATE TYPE contact_medium AS ENUM ('email', 'phone', 'in-person', 'mail', 'text');

CREATE TABLE contact_attempts (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    service_provider_id     UUID NOT NULL REFERENCES users(id),
    medium                  contact_medium NOT NULL,
    description             TEXT NOT NULL,
    date_time               TIMESTAMP NOT NULL,
    tags                    TEXT[],
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_contact_attempts_tenant ON contact_attempts(tenant_id);
CREATE INDEX idx_contact_attempts_client ON contact_attempts(client_id);
CREATE INDEX idx_contact_attempts_provider ON contact_attempts(service_provider_id);
CREATE INDEX idx_contact_attempts_date ON contact_attempts(date_time DESC);
```

### 9. stability_plans

Client stability plans generated from intake forms.

```sql
CREATE TABLE stability_plans (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    version             INTEGER NOT NULL DEFAULT 1,
    content             TEXT NOT NULL,
    status              VARCHAR(50) DEFAULT 'Draft',  -- Draft, Finalized
    finalized_at        TIMESTAMP,
    finalized_by        UUID REFERENCES users(id),
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          UUID NOT NULL REFERENCES users(id),
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by          UUID NOT NULL REFERENCES users(id),
    deleted_at          TIMESTAMP NULL
);

CREATE INDEX idx_stability_plans_tenant ON stability_plans(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_stability_plans_client ON stability_plans(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_stability_plans_status ON stability_plans(status) WHERE deleted_at IS NULL;
```

---

## Service and Claims

### 10. services

Core service/update/claim entity.

```sql
CREATE TYPE claim_status AS ENUM (
    'Draft', 'Pending Provider Review', 'Pending Admin Review', 'Not Submitted',
    'In Review', 'Submitted', 'Paid', 'Denied', 'Rejected', 'Incomplete',
    'Not Billable', 'Duplicate', 'On Hold', 'TooEarly', 'MaybeTooEarly'
);

CREATE TYPE service_source AS ENUM (
    'App', 'Manual', 'Voicemail', 'Email', 'Import', 'API'
);

CREATE TYPE signature_type AS ENUM (
    'DigitalSignature', 'PhoneNumber', 'Email', 'AppSession', 'None'
);

CREATE TABLE services (
    id                                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id                           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    service_provider_id                 UUID NOT NULL REFERENCES users(id),

    -- Service Details
    fcs_program                         VARCHAR(50) NOT NULL,  -- 'Housing' or 'Employment'
    service_date                        DATE NOT NULL,
    start_time                          TIME,
    end_time                            TIME,
    duration_minutes                    INTEGER NOT NULL,
    place_of_service                    VARCHAR(255) NOT NULL,

    -- Documentation
    transcript                          TEXT,  -- Original report or transcription
    compliant_note                      TEXT,  -- AI-generated then editable

    -- Claim Status
    claim_status                        claim_status NOT NULL DEFAULT 'Draft',
    rejection_reason                    TEXT,
    non_billable_flag                   BOOLEAN DEFAULT false,
    duplicate_flag                      BOOLEAN DEFAULT false,
    out_of_date_flag                    BOOLEAN DEFAULT false,
    etr_related                         BOOLEAN DEFAULT false,

    -- Financial
    revenue                             NUMERIC(10, 2),
    contractor_cost                     NUMERIC(10, 2),

    -- Signature
    service_provider_signature_type     signature_type,
    service_provider_signature_value    VARCHAR(255),

    -- Metadata
    source                              service_source NOT NULL,
    submitted_to_wellpoint_at           TIMESTAMP,
    paid_date                           DATE,
    tags                                TEXT[],

    -- Standard Fields
    created_at                          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                          UUID NOT NULL REFERENCES users(id),
    updated_at                          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by                          UUID NOT NULL REFERENCES users(id),
    deleted_at                          TIMESTAMP NULL,

    CONSTRAINT check_duration_multiple_15 CHECK (duration_minutes % 15 = 0),
    CONSTRAINT check_duration_positive CHECK (duration_minutes > 0)
);

CREATE INDEX idx_services_tenant ON services(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_client ON services(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_provider ON services(service_provider_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_date ON services(service_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_status ON services(claim_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_program ON services(fcs_program) WHERE deleted_at IS NULL;
CREATE INDEX idx_services_duplicate ON services(duplicate_flag) WHERE duplicate_flag = true AND deleted_at IS NULL;
CREATE INDEX idx_services_tags ON services USING GIN(tags);

-- Composite index for duplicate detection
CREATE INDEX idx_services_duplicate_check ON services(client_id, service_date, fcs_program)
    WHERE claim_status NOT IN ('Rejected', 'Not Billable') AND deleted_at IS NULL;
```

**Constraints**:
- Duration must be multiple of 15 minutes
- One billable service per client per program per day (enforced in application logic)

### 11. etr_requests

Exception to Rule requests for exceeding service limits.

```sql
CREATE TYPE etr_status AS ENUM (
    'Draft', 'Pending CaseManager Approval', 'Pending Admin Approval',
    'Submitted', 'Approved', 'Denied'
);

CREATE TABLE etr_requests (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    fcs_program             VARCHAR(50) NOT NULL,
    trigger_reason          TEXT NOT NULL,
    draft_document_url      VARCHAR(500),
    status                  etr_status NOT NULL DEFAULT 'Draft',
    case_manager_approved_at TIMESTAMP,
    case_manager_approved_by UUID REFERENCES users(id),
    admin_approved_at       TIMESTAMP,
    admin_approved_by       UUID REFERENCES users(id),
    submitted_at            TIMESTAMP,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id),
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by              UUID NOT NULL REFERENCES users(id),
    deleted_at              TIMESTAMP NULL
);

CREATE INDEX idx_etr_tenant ON etr_requests(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_etr_client ON etr_requests(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_etr_status ON etr_requests(status) WHERE deleted_at IS NULL;
```

### 12. expense_reimbursements

Track expense requests for client-related costs.

```sql
CREATE TYPE expense_status AS ENUM ('Pending', 'Approved', 'Denied', 'Paid');

CREATE TABLE expense_reimbursements (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id               UUID REFERENCES clients(id),  -- Optional for general expenses
    requester_id            UUID NOT NULL REFERENCES users(id),
    date                    DATE NOT NULL,
    amount                  NUMERIC(10, 2) NOT NULL,
    description             TEXT NOT NULL,
    justification           TEXT,
    receipt_url             VARCHAR(500) NOT NULL,
    status                  expense_status NOT NULL DEFAULT 'Pending',
    approved_by             UUID REFERENCES users(id),
    approved_at             TIMESTAMP,
    paid_at                 DATE,
    tags                    TEXT[],
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id),
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by              UUID NOT NULL REFERENCES users(id),
    deleted_at              TIMESTAMP NULL,

    CONSTRAINT check_amount_cap CHECK (amount <= 100.00)
);

CREATE INDEX idx_expenses_tenant ON expense_reimbursements(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_expenses_client ON expense_reimbursements(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_expenses_requester ON expense_reimbursements(requester_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_expenses_status ON expense_reimbursements(status) WHERE deleted_at IS NULL;
```

---

## Communication and Collaboration

### 13. discussions

Threaded case notes and client discussions.

```sql
CREATE TABLE discussions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    parent_post_id      UUID REFERENCES discussions(id) ON DELETE CASCADE,
    content             TEXT NOT NULL,
    author_id           UUID NOT NULL REFERENCES users(id),
    attachments         JSONB,  -- Array of file references
    tags                TEXT[],
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMP NULL
);

CREATE INDEX idx_discussions_tenant ON discussions(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_discussions_client ON discussions(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_discussions_parent ON discussions(parent_post_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_discussions_author ON discussions(author_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_discussions_created ON discussions(created_at DESC) WHERE deleted_at IS NULL;
```

### 14. documents

Classified document storage with versioning.

```sql
CREATE TYPE high_level_document_type AS ENUM (
    'Enrollment', 'Risk Factor', 'Health Need', 'Other'
);

CREATE TABLE documents (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    uploaded_by             UUID NOT NULL REFERENCES users(id),
    file_url                VARCHAR(500) NOT NULL,
    file_name               VARCHAR(255) NOT NULL,
    file_size_bytes         BIGINT,
    file_mime_type          VARCHAR(100),
    high_level_type         high_level_document_type NOT NULL,
    specific_type           VARCHAR(100),
    version                 INTEGER NOT NULL DEFAULT 1,
    supersedes_document_id  UUID REFERENCES documents(id),
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id),
    deleted_at              TIMESTAMP NULL
);

CREATE INDEX idx_documents_tenant ON documents(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_documents_client ON documents(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_documents_type ON documents(high_level_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_documents_supersedes ON documents(supersedes_document_id) WHERE deleted_at IS NULL;
```

### 15. case_conferences

Meeting scheduling, transcripts, and summaries.

```sql
CREATE TYPE meeting_type AS ENUM ('BiMonthly', 'Weekly', 'Specialist', 'Ad Hoc');

CREATE TABLE case_conferences (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    schedule                TIMESTAMP NOT NULL,
    attendees               UUID[] NOT NULL,
    meeting_type            meeting_type NOT NULL,
    video_conference_link   VARCHAR(500),
    transcript_url          VARCHAR(500),
    ai_summary              TEXT,
    ai_action_items         TEXT,
    fidelity_flags          JSONB,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id),
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by              UUID NOT NULL REFERENCES users(id),
    deleted_at              TIMESTAMP NULL
);

CREATE INDEX idx_conferences_tenant ON case_conferences(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_conferences_schedule ON case_conferences(schedule DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_conferences_type ON case_conferences(meeting_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_conferences_attendees ON case_conferences USING GIN(attendees);
```

### 16. resources

Resource directory for client referrals.

```sql
CREATE TABLE resources (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID REFERENCES tenants(id),  -- NULL for global resources
    name                VARCHAR(255) NOT NULL,
    description         TEXT,
    category            VARCHAR(100) NOT NULL,
    contact_info        JSONB,
    url                 VARCHAR(500),
    phone               VARCHAR(20),
    location            VARCHAR(500),
    service_area        TEXT[],
    tags                TEXT[],
    active              BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          UUID NOT NULL REFERENCES users(id),
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by          UUID NOT NULL REFERENCES users(id),
    deleted_at          TIMESTAMP NULL
);

CREATE INDEX idx_resources_tenant ON resources(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_resources_category ON resources(category) WHERE deleted_at IS NULL;
CREATE INDEX idx_resources_active ON resources(active) WHERE deleted_at IS NULL;
CREATE INDEX idx_resources_tags ON resources USING GIN(tags);
CREATE INDEX idx_resources_service_area ON resources USING GIN(service_area);
```

---

## Configuration and Settings

### 17. wellpoint_reminders

SLA-based follow-up tracking for Wellpoint submissions.

```sql
CREATE TYPE reminder_entity_type AS ENUM (
    'Assessment', 'ETR', 'Switch', 'Claim'
);

CREATE TYPE reminder_status AS ENUM ('Pending', 'Triggered', 'Cancelled', 'Completed');

CREATE TABLE wellpoint_reminders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    related_entity_type     reminder_entity_type NOT NULL,
    related_entity_id       UUID NOT NULL,
    due_at                  TIMESTAMP NOT NULL,
    status                  reminder_status NOT NULL DEFAULT 'Pending',
    triggered_at            TIMESTAMP,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_reminders_tenant ON wellpoint_reminders(tenant_id);
CREATE INDEX idx_reminders_due ON wellpoint_reminders(due_at) WHERE status = 'Pending';
CREATE INDEX idx_reminders_entity ON wellpoint_reminders(related_entity_type, related_entity_id);
CREATE INDEX idx_reminders_status ON wellpoint_reminders(status);
```

---

## Audit and Logging

### 18. audit_logs

Immutable audit trail for all sensitive operations.

```sql
CREATE TYPE audit_action AS ENUM (
    'CREATE', 'READ', 'UPDATE', 'DELETE',
    'LOGIN', 'LOGOUT', 'LOGIN_FAILED',
    'PERMISSION_CHANGE', 'EXPORT', 'BULK_ACTION'
);

CREATE TYPE audit_result AS ENUM ('SUCCESS', 'FAILURE', 'PARTIAL');

CREATE TABLE audit_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tenant_id           UUID REFERENCES tenants(id),
    user_id             UUID REFERENCES users(id),
    action              audit_action NOT NULL,
    entity_type         VARCHAR(100),
    entity_id           UUID,
    ip_address          INET,
    user_agent          TEXT,
    request_id          VARCHAR(100),
    result              audit_result NOT NULL,
    changes             JSONB,
    metadata            JSONB
);

CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_request ON audit_logs(request_id);

-- Partition by month for performance
CREATE TABLE audit_logs_2025_01 PARTITION OF audit_logs
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
-- (Create partitions dynamically as needed)
```

### 19. api_request_logs

External API call logging for compliance and debugging.

```sql
CREATE TYPE api_target_system AS ENUM (
    'Wellpoint', 'ProviderOne', 'Stedi', '211',
    'VideoConference', 'Telephony', 'Email', 'Gemini'
);

CREATE TABLE api_request_logs (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                   UUID REFERENCES tenants(id),
    target_system               api_target_system NOT NULL,
    request_timestamp           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    request_method              VARCHAR(10) NOT NULL,
    request_url                 VARCHAR(1000) NOT NULL,
    request_headers_sanitized   JSONB,
    request_body_sanitized      JSONB,
    response_timestamp          TIMESTAMP,
    response_status             INTEGER,
    response_headers_sanitized  JSONB,
    response_body_sanitized     JSONB,
    correlation_id              VARCHAR(100),
    user_id                     UUID REFERENCES users(id),
    client_id                   UUID REFERENCES clients(id),
    error_message               TEXT,
    retry_count                 INTEGER DEFAULT 0
);

CREATE INDEX idx_api_logs_tenant ON api_request_logs(tenant_id);
CREATE INDEX idx_api_logs_target ON api_request_logs(target_system);
CREATE INDEX idx_api_logs_timestamp ON api_request_logs(request_timestamp DESC);
CREATE INDEX idx_api_logs_user ON api_request_logs(user_id);
CREATE INDEX idx_api_logs_client ON api_request_logs(client_id);
CREATE INDEX idx_api_logs_correlation ON api_request_logs(correlation_id);

-- Partition by month for performance
CREATE TABLE api_request_logs_2025_01 PARTITION OF api_request_logs
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
-- (Create partitions dynamically as needed)
```

---

## Indexes and Performance

### Multi-Tenant Query Performance

All queries must include `tenant_id` filter. Row-level security policies:

```sql
-- Example RLS policy for clients table
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON clients
    USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE POLICY system_admin_policy ON clients
    USING (current_setting('app.user_role') = 'AHSystemAdmin');
```

### Composite Indexes for Common Queries

```sql
-- Dashboard: Active clients for case manager
CREATE INDEX idx_clients_dashboard ON clients(tenant_id, assigned_case_manager_id, client_status)
    WHERE deleted_at IS NULL;

-- Services: Recent services for client
CREATE INDEX idx_services_client_recent ON services(client_id, service_date DESC)
    WHERE deleted_at IS NULL;

-- Claims: Pending admin review
CREATE INDEX idx_services_admin_review ON services(tenant_id, claim_status)
    WHERE claim_status = 'Pending Admin Review' AND deleted_at IS NULL;
```

### Full-Text Search

```sql
-- Full-text search on client names
CREATE INDEX idx_clients_name_fts ON clients
    USING GIN(to_tsvector('english', full_name));

-- Example query:
-- SELECT * FROM clients
-- WHERE to_tsvector('english', full_name) @@ plainto_tsquery('english', 'John Doe');
```

---

## Data Migration

### Version Control

Use migration tools like Prisma Migrate, Flyway, or custom scripts:

```sql
CREATE TABLE schema_migrations (
    version     VARCHAR(50) PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    applied_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### Sample Migration: Add New Field

```sql
-- V001__add_client_preferred_language.sql
ALTER TABLE clients ADD COLUMN preferred_language VARCHAR(50);
CREATE INDEX idx_clients_language ON clients(preferred_language);

INSERT INTO schema_migrations (version, name)
VALUES ('001', 'add_client_preferred_language');
```

### Data Seeding

```sql
-- Seed default resources
INSERT INTO resources (id, name, category, description, active, created_by, updated_by)
VALUES
    (gen_random_uuid(), 'Washington 211', 'General', 'Statewide information and referral service', true,
     (SELECT id FROM users WHERE email = 'system@anything-helps.org'),
     (SELECT id FROM users WHERE email = 'system@anything-helps.org'));
```

---

## Backup and Recovery

### Backup Strategy

1. **Automated Daily Backups** (Cloud SQL):
   - Full backup daily at 2 AM UTC
   - 7-day retention
   - Point-in-time recovery enabled

2. **Long-Term Archival**:
   - Monthly exports to Cloud Storage
   - 7-year retention for HIPAA compliance
   - Encrypted with customer-managed keys

3. **Disaster Recovery**:
   - Cross-region replication for critical data
   - RPO: < 1 hour
   - RTO: < 4 hours

### Recovery Procedures

```bash
# Restore from backup
gcloud sql backups restore BACKUP_ID \
    --backup-instance=SOURCE_INSTANCE \
    --backup-project=PROJECT_ID \
    --instance=TARGET_INSTANCE

# Point-in-time recovery
gcloud sql instances clone SOURCE_INSTANCE TARGET_INSTANCE \
    --point-in-time='2025-01-10T12:00:00Z'
```

---

**Document Version**: 1.0
**Last Updated**: 2025-01-10
**Schema Version**: 1.0.0
