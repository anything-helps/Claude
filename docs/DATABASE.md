# Pathfinders Client Management — Database Schema

_Last updated: 2025-01-10_

## 1. Overview
The platform uses **Cloud SQL for PostgreSQL 15** as the canonical transactional database. All tables are scoped by `tenant_id` (UUID v4) unless explicitly global. PostgreSQL Row Level Security (RLS) and Prisma middleware enforce tenant isolation. Sensitive fields employ envelope encryption: AES-256-GCM at the application layer with keys stored in Cloud KMS, and Transparent Data Encryption (TDE) at rest.

## 2. Conventions
- Primary keys use UUID v4 (`uuid_generate_v4()`).
- Timestamps are stored in UTC (`timestamptz`).
- Enumerations are modeled as PostgreSQL enums (see §3).
- `created_at`/`updated_at` tracked via triggers.
- Foreign keys cascade on update; deletion uses `ON DELETE RESTRICT` unless otherwise noted.
- All tables include composite index `(tenant_id, <domain field>)` to optimize scoped queries.

## 3. Enumerations
| Enum | Values |
| --- | --- |
| `user_role` | `CaseManager`, `ServiceProvider`, `Administrator`, `Manager`, `Leadership`, `Auditor`, `AHSystemAdmin` |
| `client_status` | `Onboarding`, `Active`, `PaperworkHold`, `Inactive`, `Ineligible` |
| `onboarding_status` | `NewClient`, `MorePIINeeded`, `Eligible`, `EnrollmentSubmitted`, `ReadyForIntake`, `Completed`, `NotCompleted`, `ValidateHealthNeed`, `ValidateRiskFactor`, `ValidateBoth`, `ProviderSwitchRequired`, `MedicaidInactive`, `MedicaidIneligible`, `Waitlist`, `PaperworkSubmitted` |
| `ah_intake_status` | `Completed`, `MedicaidInactive`, `NotCompleted`, `ValidateHealthNeed`, `ValidateRiskFactor`, `ValidateBoth` |
| `eligibility_status` | `Unknown`, `CheckProviderOne`, `Eligible`, `Ineligible`, `Inactive`, `NotFound`, `PendingDocumentation` |
| `housing_status` | `Unknown`, `Unsheltered`, `VehicleResident`, `Sheltered`, `Treatment`, `Institution`, `UnstablyHoused`, `Housed`, `Other`, `NewLease`, `Unhoused`, `TemporaryShelter`, `PermanentHousing` |
| `employment_status` | `Unknown`, `Unemployed`, `PartTime`, `FullTime`, `Seasonal`, `Gig`, `SelfEmployed`, `Student`, `Retired`, `UnableToWork`, `Other` |
| `gender` | `Female`, `Male`, `NonBinary`, `Transgender`, `TwoSpirit`, `Intersex`, `Questioning`, `PreferNotToSay`, `Other` |
| `race` | `AmericanIndianOrAlaskaNative`, `Asian`, `BlackOrAfricanAmerican`, `NativeHawaiianOrPacificIslander`, `White`, `Multiracial`, `Unknown`, `PreferNotToSay`, `Other` |
| `ethnicity` | `HispanicOrLatino`, `NotHispanicOrLatino`, `Unknown`, `PreferNotToSay` |
| `veteran_status` | `Yes`, `No`, `Unknown`, `PreferNotToSay` |
| `immigration_status` | `Citizen`, `PermanentResident`, `RefugeeAsylee`, `Undocumented`, `Unknown`, `PreferNotToSay` |
| `fcs_program` | `Housing`, `Employment`, `Other` |
| `claim_status` | `Draft`, `PendingProviderReview`, `PendingAdminReview`, `NotSubmitted`, `InReview`, `Submitted`, `Paid`, `Denied`, `Rejected`, `Incomplete`, `NotBillable`, `Duplicate`, `OnHold`, `TooEarly`, `MaybeTooEarly` |
| `etr_status` | `Draft`, `PendingCaseManagerApproval`, `PendingAdminApproval`, `Submitted`, `Approved`, `Denied` |
| `assessment_type` | `InitialAssessment`, `Reauthorization`, `Denial`, `Rejection`, `Waitlist`, `FCSProviderSwitchTo`, `FCSProviderSwitchFrom`, `ETRSubmitted`, `ETRApproved` |
| `assessment_status` | `Authorized`, `Rejected`, `Denied`, `Waitlist` |
| `discussion_tag` | Free text (stored as array) |
| `document_high_level_type` | `Enrollment`, `RiskFactor`, `HealthNeed`, `Other` |
| `meeting_type` | `BiMonthly`, `Weekly`, `Specialist`, `AdHoc` |
| `expense_status` | `Pending`, `Approved`, `Denied`, `Paid` |
| `reminder_status` | `Pending`, `Triggered`, `Cancelled` |
| `resource_category` | `Housing`, `EvictionPrevention`, `Employment`, `Legal`, `Health`, `Benefits`, `Transportation`, `Food`, `Other` |
| `notification_channel` | `email`, `sms`, `push`, `in_app` |

## 4. Table Definitions

### 4.1 Tenant
| Column | Type | Constraints |
| --- | --- | --- |
| tenant_id | UUID | PK |
| name | text | NOT NULL |
| contact_info | jsonb | Nullable |
| workspace_domains | text[] | NOT NULL |
| payment_tier | text | NOT NULL, CHECK against allowed tiers |
| active | boolean | DEFAULT true |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

**Indexes**: `idx_tenant_active (active)`

### 4.2 OrgConfig
| Column | Type | Constraints |
| --- | --- | --- |
| tenant_id | UUID | PK, FK → Tenant |
| enabled_programs | fcs_program[] | NOT NULL |
| google_workspace_domains | text[] | NOT NULL |
| voicemail_number | text | Nullable |
| voicemail_enabled | boolean | DEFAULT false |
| email_reporting_address | text | Nullable |
| email_reporting_enabled | boolean | DEFAULT false |
| admin_reviews_services | boolean | DEFAULT false |
| require_digital_signature_for_services | boolean | DEFAULT true |
| team_mode_enabled | boolean | DEFAULT false |
| client_max_per_case_manager | integer | DEFAULT 8 |
| fcs_service_limits | jsonb | NOT NULL (schema-enforced) |
| contact_attempt_threshold | integer | DEFAULT 4 |
| emergency_mode_enabled | boolean | DEFAULT false |
| emergency_regions_required | boolean | DEFAULT false |
| allowed_regions | text[] | NOT NULL |
| wellpoint_sla_definitions | jsonb | NOT NULL |
| notification_channels_allowed | text[] | NOT NULL |
| notification_digest_options | text[] | NOT NULL |
| roi_form_urls | jsonb | NOT NULL |
| disenrollment_form_url | text | NOT NULL |
| death_reporting_guidelines_url | text | NOT NULL |
| allowed_place_of_service | text[] | NOT NULL |
| document_type_taxonomy | jsonb | NOT NULL |
| allowed_document_types | jsonb | NOT NULL |
| logging_policies | jsonb | NOT NULL |
| claim_submission_rules | jsonb | NOT NULL |
| case_conference_schedule | jsonb | NOT NULL |
| independent_contractor_requirements_enforcement | boolean | DEFAULT false |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

### 4.3 User
| Column | Type | Constraints |
| --- | --- | --- |
| user_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| email | citext | UNIQUE (tenant scoped) |
| display_name | text | NOT NULL |
| roles | user_role[] | NOT NULL |
| status | text | CHECK (`status` IN ('active','inactive')) |
| phone_numbers | text[] | NOT NULL DEFAULT '{}' |
| settings_id | UUID | FK → UserSettings |
| allowed_domains | text[] | Nullable |
| hipaa_training_completed | boolean | DEFAULT false |
| baa_signed | boolean | DEFAULT false |
| secondary_income_proof_submitted | boolean | DEFAULT false |
| last_login_at | timestamptz | Nullable |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

**Indexes**: `idx_user_tenant_email (tenant_id, email)`, `idx_user_roles (tenant_id, roles)`

### 4.4 Team
| Column | Type | Constraints |
| --- | --- | --- |
| team_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| name | text | NOT NULL |
| member_user_ids | UUID[] | NOT NULL |
| active | boolean | DEFAULT true |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

### 4.5 Client
| Column | Type | Constraints |
| --- | --- | --- |
| client_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| first_name | text | NOT NULL |
| middle_name | text | Nullable |
| last_name | text | NOT NULL |
| full_name | text | GENERATED ALWAYS AS (concat_ws(' ', first_name, middle_name, last_name)) STORED |
| alias | text | Nullable |
| aliases | text[] | DEFAULT '{}' |
| date_of_birth | date | NOT NULL |
| ssn | bytea | Encrypted, NULLABLE |
| provider_one_number | bytea | Encrypted, Nullable |
| phone_number | text | Nullable |
| email_address | citext | Nullable |
| facebook_username | text | Nullable |
| street_address_1 | text | Nullable |
| street_address_2 | text | Nullable |
| city | text | NOT NULL |
| state | text | NOT NULL |
| zipcode | text | NOT NULL |
| county | text | Nullable |
| regions | text[] | NOT NULL DEFAULT '{}' |
| gender | gender | Nullable |
| race | race | Nullable |
| ethnicity | ethnicity | Nullable |
| veteran_status | veteran_status | Nullable |
| immigration_status | immigration_status | Nullable |
| client_status | client_status | DEFAULT 'Onboarding' |
| onboarding_status | onboarding_status | DEFAULT 'NewClient' |
| ah_intake_status | ah_intake_status | DEFAULT 'NotCompleted' |
| eligibility_status | eligibility_status | DEFAULT 'Unknown' |
| housing_status | housing_status | DEFAULT 'Unknown' |
| housing_path | text | Nullable |
| employment_status | employment_status | DEFAULT 'Unknown' |
| assigned_case_manager_id | UUID | FK → User, NULLABLE |
| assigned_team_id | UUID | FK → Team, NULLABLE |
| case_manager_email | citext | Nullable |
| case_manager_group | text | Nullable |
| case_workers | UUID[] | DEFAULT '{}' |
| sh_confirmation | date | Nullable |
| sh_enrollment_date | date | Nullable |
| sh_auth_start | date | Nullable |
| sh_auth_end | date | Nullable |
| sh_reauth_count | integer | DEFAULT 0 |
| sh_claim_units_allocated | integer | DEFAULT 0 |
| sh_claim_units_used | integer | DEFAULT 0 |
| sh_claims_left | integer | GENERATED ALWAYS AS (greatest(sh_claim_units_allocated - sh_claim_units_used,0)) STORED |
| se_confirmation | date | Nullable |
| se_enrollment_date | date | Nullable |
| se_auth_start | date | Nullable |
| se_auth_end | date | Nullable |
| se_reauth_count | integer | DEFAULT 0 |
| se_claim_units_allocated | integer | DEFAULT 0 |
| se_claim_units_used | integer | DEFAULT 0 |
| se_units_left | integer | GENERATED ALWAYS AS (greatest(se_claim_units_allocated - se_claim_units_used,0)) STORED |
| medicaid_review_date | date | Nullable |
| paperwork_due_date | date | Nullable |
| hold_date | date | Nullable |
| last_fcs_provider | text | Nullable |
| inactive_reason | text | Nullable |
| etr_needed | boolean | DEFAULT false |
| tags | text[] | DEFAULT '{}' |
| stability_plan_id | UUID | Nullable (FK → Document) |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

**Indexes**: `idx_client_tenant_status`, `idx_client_case_manager`, `idx_client_provider_one`, `idx_client_regions` (GIN)

### 4.6 Service
| Column | Type | Constraints |
| --- | --- | --- |
| service_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| service_provider_id | UUID | FK → User |
| fcs_program | fcs_program | NOT NULL |
| service_date | date | NOT NULL |
| start_time | time | Nullable |
| end_time | time | Nullable |
| duration_minutes | integer | NOT NULL, CHECK (duration_minutes % 15 = 0) |
| place_of_service | text | NOT NULL |
| transcript | text | Nullable |
| compliant_note | text | Nullable |
| claim_status | claim_status | DEFAULT 'Draft' |
| rejection_reason | text | Nullable |
| non_billable_flag | boolean | DEFAULT false |
| duplicate_flag | boolean | DEFAULT false |
| out_of_date_flag | boolean | DEFAULT false |
| etr_related | boolean | DEFAULT false |
| revenue | numeric(12,2) | Nullable |
| contractor_cost | numeric(12,2) | Nullable |
| service_provider_signature_type | text | Nullable |
| service_provider_signature_value | bytea | Nullable |
| source | text | NOT NULL |
| submitted_to_wellpoint_at | timestamptz | Nullable |
| paid_date | date | Nullable |
| tags | text[] | DEFAULT '{}' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

**Indexes**: `idx_service_client_date (tenant_id, client_id, service_date)`, `idx_service_status (tenant_id, claim_status)`, `idx_service_provider (tenant_id, service_provider_id)`

### 4.7 ETRRequest
| Column | Type | Constraints |
| --- | --- | --- |
| etr_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| fcs_program | fcs_program | NOT NULL |
| trigger_reason | text | NOT NULL |
| draft_document_url | text | Nullable |
| status | etr_status | DEFAULT 'Draft' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

**Indexes**: `idx_etr_client (tenant_id, client_id)`

### 4.8 ClientFCSAssessment
| Column | Type | Constraints |
| --- | --- | --- |
| assessment_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| direction | text | CHECK IN ('Outgoing','Incoming') |
| type | assessment_type | NOT NULL |
| fcs_program | fcs_program | NOT NULL |
| confirmation_number | text | Nullable |
| note | text | Nullable |
| auth_period_start_date | date | Nullable |
| auth_period_end_date | date | Nullable |
| claim_units | integer | Nullable |
| date_submitted | date | Nullable |
| hold_date | date | Nullable |
| paperwork_due_date | date | Nullable |
| status | assessment_status | Nullable |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

**Indexes**: `idx_assessment_client (tenant_id, client_id, fcs_program)`

### 4.9 ContactAttempt
| Column | Type | Constraints |
| --- | --- | --- |
| attempt_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| service_provider_id | UUID | FK → User |
| medium | text | NOT NULL |
| description | text | NOT NULL |
| date_time | timestamptz | NOT NULL |
| tags | text[] | DEFAULT '{}' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |

### 4.10 Discussion
| Column | Type | Constraints |
| --- | --- | --- |
| post_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| parent_post_id | UUID | FK → Discussion NULLABLE |
| content | text | NOT NULL |
| author_id | UUID | FK → User |
| attachments | jsonb | DEFAULT '[]' |
| tags | text[] | DEFAULT '{}' |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

### 4.11 Document
| Column | Type | Constraints |
| --- | --- | --- |
| document_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| uploaded_by | UUID | FK → User |
| file_url | text | NOT NULL |
| high_level_type | document_high_level_type | NOT NULL |
| specific_type | text | NOT NULL |
| version | integer | DEFAULT 1 |
| supersedes_document_id | UUID | FK → Document NULLABLE |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |

**Indexes**: `idx_document_client (tenant_id, client_id, high_level_type)`

### 4.12 CaseConference
| Column | Type | Constraints |
| --- | --- | --- |
| meeting_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| schedule | timestamptz | NOT NULL |
| recurrence | jsonb | Nullable |
| attendees | UUID[] | NOT NULL |
| meeting_type | meeting_type | NOT NULL |
| video_conference_link | text | Nullable |
| transcript_url | text | Nullable |
| ai_summary | text | Nullable |
| ai_action_items | text | Nullable |
| fidelity_flags | jsonb | DEFAULT '{}' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

### 4.13 ExpenseReimbursement
| Column | Type | Constraints |
| --- | --- | --- |
| expense_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client NULLABLE |
| requester_id | UUID | FK → User |
| date | date | NOT NULL |
| amount | numeric(10,2) | NOT NULL, CHECK (amount <= 100.00) |
| description | text | NOT NULL |
| justification | text | Nullable |
| receipt_url | text | NOT NULL |
| status | expense_status | DEFAULT 'Pending' |
| tags | text[] | DEFAULT '{}' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

### 4.14 Session
| Column | Type | Constraints |
| --- | --- | --- |
| session_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| client_id | UUID | FK → Client |
| provider_id | UUID | FK → User |
| scheduled_at | timestamptz | NOT NULL |
| duration_minutes | integer | NOT NULL |
| location | text | Nullable |
| notes | text | Nullable |
| reminder_sent_at | timestamptz | Nullable |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

### 4.15 Resource
| Column | Type | Constraints |
| --- | --- | --- |
| resource_id | UUID | PK |
| tenant_id | UUID | FK → Tenant NULLABLE (global resources) |
| name | text | NOT NULL |
| description | text | NOT NULL |
| category | resource_category | NOT NULL |
| contact_info | jsonb | Nullable |
| url | text | Nullable |
| phone | text | Nullable |
| location | text | Nullable |
| tags | text[] | DEFAULT '{}' |
| active | boolean | DEFAULT true |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

### 4.16 WellpointReminder
| Column | Type | Constraints |
| --- | --- | --- |
| reminder_id | UUID | PK |
| tenant_id | UUID | FK → Tenant |
| related_entity_type | text | NOT NULL |
| related_entity_id | UUID | NOT NULL |
| due_at | timestamptz | NOT NULL |
| status | reminder_status | DEFAULT 'Pending' |
| created_at | timestamptz | DEFAULT now() |
| created_by | UUID | FK → User |
| updated_at | timestamptz | DEFAULT now() |
| updated_by | UUID | FK → User |

### 4.17 UserSettings
| Column | Type | Constraints |
| --- | --- | --- |
| settings_id | UUID | PK |
| user_id | UUID | UNIQUE, FK → User |
| font_size | text | DEFAULT 'medium' |
| theme | text | DEFAULT 'system' |
| default_dashboard_id | text | Nullable |
| notification_preferences | jsonb | NOT NULL |
| digest_frequency | text | Nullable |
| synced_across_devices | boolean | DEFAULT true |
| created_at | timestamptz | DEFAULT now() |
| updated_at | timestamptz | DEFAULT now() |

### 4.18 APIRequestLog
| Column | Type | Constraints |
| --- | --- | --- |
| log_id | UUID | PK |
| tenant_id | UUID | Nullable |
| target_system | text | NOT NULL |
| request_timestamp | timestamptz | NOT NULL |
| request_method | text | NOT NULL |
| request_url | text | NOT NULL |
| request_headers_sanitized | jsonb | NOT NULL |
| request_body_sanitized | jsonb | NOT NULL |
| response_timestamp | timestamptz | Nullable |
| response_status | integer | Nullable |
| response_headers_sanitized | jsonb | Nullable |
| response_body_sanitized | jsonb | Nullable |
| correlation_id | text | NOT NULL |
| user_id | UUID | FK → User NULLABLE |
| client_id | UUID | FK → Client NULLABLE |

### 4.19 AuditLog (Firestore Collection)
| Field | Type | Notes |
| --- | --- | --- |
| log_id | string | UUID |
| tenant_id | string | Required |
| entity_type | string | e.g., `Client`, `Service`, `OrgConfig` |
| entity_id | string | UUID |
| action | string | `CREATE`, `UPDATE`, `DELETE`, `READ` |
| diff | map | Before/after values (redacted) |
| performed_by | string | User UUID |
| ip_address | string | Stored hashed |
| user_agent | string | Nullable |
| created_at | timestamp | Immutable |

## 5. Constraints & Triggers
- **Caseload cap**: `client_assignment_guard()` trigger prevents assigning > `OrgConfig.client_max_per_case_manager` active clients unless override flag stored in `audit_override` table.
- **Service duplicate detection**: `service_duplicate_check()` trigger ensures only one billable service per client/program/day by setting `duplicate_flag` and raising warning when conflict detected.
- **Claim timeliness**: `service_timeliness_enforcer()` sets `out_of_date_flag` when `NOW() - service_date` exceeds `claim_submission_rules.days_from_service_threshold`.
- **Signature validation**: `service_signature_validator()` ensures digital signature fields populated when required.
- **Emergency mode**: `emergency_mode_enforcer()` ensures `Client.regions` populated when OrgConfig.emergency_regions_required = true.

## 6. Partitioning & Performance
- `Service`, `AuditLog`, and `APIRequestLog` tables are partitioned by month (`PARTITION BY RANGE (date_trunc('month', created_at))`).
- GIN indexes on array/json columns (tags, roles, notification preferences) for fast filtering.
- Materialized views created for analytics (e.g., `mv_claim_submission_efficiency`) refreshed nightly.

## 7. Data Retention & Purging
- Inactive tenants: data archived to cold storage after 90 days, deleted after contractual obligations fulfilled.
- PHI deletion requests logged and executed via secure job requiring dual approval.
- Audit logs never deleted within retention window (10 years).

## 8. Schema Governance
- Prisma schema in `backend/prisma/schema.prisma` mirrors definitions and enforces enum values.
- Database migrations use Prisma Migrate with peer review and automated tests.
- Schema changes require security review to assess PHI exposure.

## 9. References
- [Architecture](ARCHITECTURE.md)
- [API Reference](API.md)
- [Security Guidelines](SECURITY.md)
- [Workflow Playbooks](WORKFLOWS.md)
