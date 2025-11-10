# Pathfinders Client Management System - API Specification

## Table of Contents
1. [API Overview](#api-overview)
2. [Authentication](#authentication)
3. [Common Patterns](#common-patterns)
4. [Auth Endpoints](#auth-endpoints)
5. [Tenant & Configuration](#tenant--configuration)
6. [User Management](#user-management)
7. [Client Management](#client-management)
8. [Service & Claims](#service--claims)
9. [Assessments & Authorizations](#assessments--authorizations)
10. [Communication](#communication)
11. [Resources](#resources)
12. [Analytics & Reporting](#analytics--reporting)
13. [AI Services](#ai-services)
14. [Error Handling](#error-handling)

---

## API Overview

### Base URL
```
Production: https://api.pathfinders.anything-helps.org/v1
Staging: https://api-staging.pathfinders.anything-helps.org/v1
Development: http://localhost:3000/v1
```

### API Versioning
- Version is included in the URL path (`/v1`, `/v2`, etc.)
- Backward-compatible changes within same major version
- Breaking changes require new major version

### Content Type
- Request: `application/json`
- Response: `application/json`
- File uploads: `multipart/form-data`

### Rate Limiting
- Per-tenant: 10,000 requests/hour
- Per-user: 1,000 requests/hour
- Headers:
  - `X-RateLimit-Limit`: Rate limit ceiling
  - `X-RateLimit-Remaining`: Requests remaining
  - `X-RateLimit-Reset`: Unix timestamp of rate limit reset

---

## Authentication

### OAuth 2.0 Flow (Google Workspace)

All users authenticate via Google OAuth with Workspace domain restriction.

#### Authorization URL
```
GET https://accounts.google.com/o/oauth2/v2/auth
  ?client_id={CLIENT_ID}
  &redirect_uri={REDIRECT_URI}
  &response_type=code
  &scope=openid email profile
  &hd={WORKSPACE_DOMAIN}
```

#### Token Exchange
```http
POST /auth/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code={AUTHORIZATION_CODE}
&client_id={CLIENT_ID}
&client_secret={CLIENT_SECRET}
&redirect_uri={REDIRECT_URI}
```

**Response**:
```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "1//abc123...",
  "token_type": "Bearer",
  "expires_in": 7200,
  "user": {
    "id": "uuid",
    "email": "user@org.com",
    "display_name": "John Doe",
    "tenant_id": "uuid",
    "roles": ["CaseManager"]
  }
}
```

### JWT Token Claims
```json
{
  "sub": "user-uuid",
  "email": "user@org.com",
  "tenant_id": "tenant-uuid",
  "roles": ["CaseManager", "ServiceProvider"],
  "iat": 1704902400,
  "exp": 1704910400
}
```

### Authorization Header
```http
Authorization: Bearer {JWT_TOKEN}
```

---

## Common Patterns

### Pagination
All list endpoints support pagination:

**Request**:
```http
GET /clients?page=1&limit=50&sort=-created_at
```

**Query Parameters**:
- `page` (default: 1): Page number
- `limit` (default: 50, max: 500): Items per page
- `sort`: Sort field (prefix with `-` for descending)

**Response**:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 250,
    "total_pages": 5,
    "has_next": true,
    "has_prev": false
  }
}
```

### Filtering
```http
GET /clients?status=Active&assigned_case_manager_id=uuid&tags=urgent
```

### Field Selection (Sparse Fieldsets)
```http
GET /clients?fields=id,first_name,last_name,client_status
```

### Search
```http
GET /clients/search?q=John+Doe&fields=name,email,phone
```

### Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": [
      {
        "field": "date_of_birth",
        "message": "Date of birth is required"
      }
    ],
    "request_id": "req_abc123"
  }
}
```

---

## Auth Endpoints

### POST /auth/login
Initiate Google OAuth login flow.

**Request**:
```json
{
  "redirect_uri": "https://app.pathfinders.org/callback"
}
```

**Response**:
```json
{
  "authorization_url": "https://accounts.google.com/o/oauth2/v2/auth?..."
}
```

---

### POST /auth/callback
Handle OAuth callback and exchange code for tokens.

**Request**:
```json
{
  "code": "4/0AY0e-abc123",
  "state": "random-state-string"
}
```

**Response**:
```json
{
  "access_token": "eyJ...",
  "refresh_token": "1//...",
  "expires_in": 7200,
  "user": {
    "id": "uuid",
    "email": "user@org.com",
    "display_name": "John Doe",
    "tenant_id": "uuid",
    "roles": ["CaseManager"]
  }
}
```

---

### POST /auth/refresh
Refresh access token using refresh token.

**Request**:
```json
{
  "refresh_token": "1//abc123..."
}
```

**Response**:
```json
{
  "access_token": "eyJ...",
  "expires_in": 7200
}
```

---

### POST /auth/logout
Invalidate current session.

**Request**: Empty body

**Response**:
```json
{
  "success": true
}
```

---

### GET /auth/user
Get current authenticated user details.

**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "email": "user@org.com",
  "display_name": "John Doe",
  "roles": ["CaseManager", "ServiceProvider"],
  "status": "active",
  "phone_numbers": ["+12065551234"],
  "hipaa_training_completed": true,
  "baa_signed": true,
  "last_login_at": "2025-01-10T12:00:00Z"
}
```

---

## Tenant & Configuration

### GET /tenants/:id
Get tenant details (AHSystemAdmin only).

**Response**:
```json
{
  "id": "uuid",
  "name": "Anything Helps",
  "contact_info": {
    "email": "admin@anything-helps.org",
    "phone": "+12065551000"
  },
  "workspace_domains": ["anything-helps.org"],
  "payment_tier": "enterprise",
  "active": true,
  "created_at": "2025-01-01T00:00:00Z"
}
```

---

### GET /config
Get current tenant configuration.

**Permissions**: Administrator

**Response**:
```json
{
  "tenant_id": "uuid",
  "enabled_programs": ["Housing", "Employment"],
  "google_workspace_domains": ["anything-helps.org"],
  "voicemail_enabled": true,
  "voicemail_number": "+12065559999",
  "email_reporting_enabled": true,
  "email_reporting_address": "services@anything-helps.org",
  "admin_reviews_services": true,
  "require_digital_signature_for_services": true,
  "team_mode_enabled": false,
  "client_max_per_case_manager": 8,
  "fcs_service_limits": {
    "default_units_per_6_months_per_program": 30,
    "one_billable_service_per_client_per_program_per_day": true
  },
  "contact_attempt_threshold": 4,
  "allowed_regions": ["King County North", "King County East", "..."],
  "claim_submission_rules": {
    "days_from_service_threshold": 7,
    "grace_period_days": 3
  }
}
```

---

### PUT /config
Update tenant configuration.

**Permissions**: Administrator

**Request**:
```json
{
  "client_max_per_case_manager": 10,
  "contact_attempt_threshold": 5,
  "email_reporting_enabled": true
}
```

**Response**: Updated config object

---

## User Management

### GET /users
List users in current tenant.

**Permissions**: Administrator, Manager

**Query Parameters**:
- `role`: Filter by role
- `status`: Filter by status (active, inactive)
- `search`: Search by name or email

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "email": "user@org.com",
      "display_name": "John Doe",
      "roles": ["CaseManager"],
      "status": "active",
      "last_login_at": "2025-01-10T10:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /users
Create new user (invitation-only).

**Permissions**: Administrator

**Request**:
```json
{
  "email": "newuser@org.com",
  "display_name": "Jane Smith",
  "roles": ["ServiceProvider"],
  "phone_numbers": ["+12065551234"]
}
```

**Response**:
```json
{
  "id": "uuid",
  "email": "newuser@org.com",
  "display_name": "Jane Smith",
  "roles": ["ServiceProvider"],
  "status": "active",
  "invitation_sent": true
}
```

---

### GET /users/:id
Get user details.

**Permissions**: Self, Administrator, Manager (for supervised users)

**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "email": "user@org.com",
  "display_name": "John Doe",
  "roles": ["CaseManager", "ServiceProvider"],
  "status": "active",
  "phone_numbers": ["+12065551234"],
  "hipaa_training_completed": true,
  "baa_signed": true,
  "last_login_at": "2025-01-10T12:00:00Z",
  "created_at": "2024-06-01T00:00:00Z"
}
```

---

### PUT /users/:id
Update user details.

**Permissions**: Self (limited fields), Administrator

**Request**:
```json
{
  "display_name": "John Michael Doe",
  "phone_numbers": ["+12065551234", "+12065555678"],
  "roles": ["CaseManager", "ServiceProvider"]
}
```

**Response**: Updated user object

---

### GET /users/:id/settings
Get user settings.

**Permissions**: Self

**Response**:
```json
{
  "font_size": "medium",
  "theme": "dark",
  "default_dashboard_id": "casemanager_dashboard",
  "notification_preferences": {
    "eligibility_status_change": {
      "channels": ["email", "push"],
      "immediate": true
    },
    "service_duplicate_detected": {
      "channels": ["in-app"],
      "immediate": false
    }
  },
  "digest_frequency": "daily"
}
```

---

### PUT /users/:id/settings
Update user settings.

**Permissions**: Self

**Request**: Partial settings object

**Response**: Updated settings object

---

### GET /teams
List teams in current tenant.

**Permissions**: Administrator, Manager

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "North Region Team",
      "member_user_ids": ["uuid1", "uuid2", "uuid3"],
      "active": true,
      "created_at": "2025-01-01T00:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /teams
Create new team.

**Permissions**: Administrator

**Request**:
```json
{
  "name": "South Region Team",
  "member_user_ids": ["uuid1", "uuid2"]
}
```

**Response**: Created team object

---

## Client Management

### GET /clients
List clients.

**Permissions**: All roles (scope varies by role)

**Query Parameters**:
- `status`: Filter by client_status
- `eligibility_status`: Filter by eligibility
- `assigned_case_manager_id`: Filter by case manager
- `assigned_team_id`: Filter by team
- `tags`: Filter by tags
- `search`: Search by name, phone, email

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "first_name": "John",
      "last_name": "Doe",
      "date_of_birth": "1990-01-15",
      "client_status": "Active",
      "eligibility_status": "Eligible",
      "assigned_case_manager_id": "uuid",
      "case_manager_email": "manager@org.com",
      "sh_claims_left": 15,
      "se_units_left": 20,
      "tags": ["housing-priority", "medical-needs"]
    }
  ],
  "pagination": {...}
}
```

---

### POST /clients
Create new client (enrollment).

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "first_name": "John",
  "middle_name": "Michael",
  "last_name": "Doe",
  "date_of_birth": "1990-01-15",
  "ssn": "123-45-6789",
  "provider_one_number": "WA123456789",
  "phone_number": "+12065551234",
  "email_address": "john.doe@example.com",
  "street_address_1": "123 Main St",
  "city": "Seattle",
  "state": "WA",
  "zipcode": "98101",
  "county": "King",
  "regions": ["King County North"],
  "gender": "Male",
  "race": "White",
  "ethnicity": "Not Hispanic or Latino",
  "veteran_status": "Not a Veteran",
  "housing_status": "Unsheltered",
  "employment_status": "Unemployed",
  "assigned_case_manager_id": "uuid",
  "client_digital_signature": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "id": "uuid",
  "first_name": "John",
  "last_name": "Doe",
  "client_status": "Onboarding",
  "onboarding_status": "Eligible",
  "eligibility_status": "Check ProviderOne",
  "enrollment_pdf_url": "https://storage.../enrollment_uuid.pdf",
  "created_at": "2025-01-10T12:00:00Z"
}
```

---

### GET /clients/:id
Get client details.

**Permissions**: Assigned providers, CaseManager, Administrator, Manager, Auditor

**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "first_name": "John",
  "middle_name": "Michael",
  "last_name": "Doe",
  "full_name": "John Michael Doe",
  "alias": "Johnny",
  "aliases": ["Johnny", "JD"],
  "date_of_birth": "1990-01-15",
  "provider_one_number": "WA123456789",
  "phone_number": "+12065551234",
  "email_address": "john.doe@example.com",
  "street_address_1": "123 Main St",
  "city": "Seattle",
  "state": "WA",
  "zipcode": "98101",
  "county": "King",
  "regions": ["King County North"],
  "gender": "Male",
  "race": "White",
  "ethnicity": "Not Hispanic or Latino",
  "veteran_status": "Not a Veteran",
  "housing_status": "Unsheltered",
  "housing_path": "Moving from emergency shelter to transitional housing",
  "employment_status": "Unemployed",
  "client_status": "Active",
  "onboarding_status": "Completed",
  "eligibility_status": "Eligible",
  "assigned_case_manager_id": "uuid",
  "case_manager_email": "manager@org.com",
  "sh_confirmation": true,
  "sh_enrollment_date": "2025-01-05",
  "sh_auth_start": "2025-01-05",
  "sh_auth_end": "2025-07-05",
  "sh_claim_units_allocated": 30,
  "sh_claim_units_used": 15,
  "sh_claims_left": 15,
  "se_units_left": 20,
  "medicaid_review_date": "2025-04-01",
  "paperwork_due_date": "2025-02-15",
  "stability_plan_id": "uuid",
  "tags": ["housing-priority"],
  "created_at": "2025-01-01T00:00:00Z",
  "updated_at": "2025-01-10T12:00:00Z"
}
```

**Note**: `ssn` field excluded unless Administrator/Auditor with explicit permission

---

### PUT /clients/:id
Update client details.

**Permissions**: Assigned CaseManager, Administrator

**Request**: Partial client object

**Response**: Updated client object

---

### POST /clients/:id/eligibility-check
Trigger manual eligibility verification.

**Permissions**: CaseManager, Administrator

**Response**:
```json
{
  "check_id": "uuid",
  "status": "in_progress",
  "message": "Eligibility check initiated"
}
```

**Async Notification**: Result sent via notification system when complete

---

### GET /clients/:id/summary
Get client summary with computed fields.

**Permissions**: Assigned providers, CaseManager, Administrator

**Response**:
```json
{
  "client_id": "uuid",
  "full_name": "John Michael Doe",
  "total_services": {
    "Housing": 15,
    "Employment": 8
  },
  "last_service_date": "2025-01-09",
  "claims_status": {
    "Housing": "15 (12)",
    "Employment": "20 (18)"
  },
  "alerts": [
    {
      "type": "medicaid_review_due",
      "message": "Medicaid review due by 2025-04-01",
      "priority": "high"
    }
  ]
}
```

---

### POST /clients/:id/inactivate
Mark client as inactive.

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "inactive_reason": "Moved to another provider",
  "notes": "Client transferred to XYZ Services"
}
```

**Response**: Updated client with `client_status=Inactive`

---

### GET /clients/:id/contact-attempts
Get contact attempt history.

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "medium": "phone",
      "description": "Left voicemail",
      "date_time": "2025-01-10T09:00:00Z",
      "service_provider_id": "uuid",
      "service_provider_name": "Jane Smith"
    }
  ],
  "pagination": {...}
}
```

---

### POST /clients/:id/contact-attempts
Record new contact attempt.

**Permissions**: Assigned providers

**Request**:
```json
{
  "medium": "phone",
  "description": "Spoke with client, scheduled intake appointment",
  "date_time": "2025-01-10T14:30:00Z",
  "tags": ["successful-contact"]
}
```

**Response**: Created contact attempt object

---

## Service & Claims

### GET /services
List services (claims/updates).

**Permissions**: All roles (scope varies)

**Query Parameters**:
- `client_id`: Filter by client
- `service_provider_id`: Filter by provider
- `fcs_program`: Filter by program (Housing, Employment)
- `claim_status`: Filter by status
- `service_date_from`, `service_date_to`: Date range
- `duplicate_flag`: Filter duplicates
- `source`: Filter by source (App, Voicemail, Email, etc.)

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "client_name": "John Doe",
      "service_provider_id": "uuid",
      "service_provider_name": "Jane Smith",
      "fcs_program": "Housing",
      "service_date": "2025-01-09",
      "duration_minutes": 60,
      "place_of_service": "Office",
      "claim_status": "Submitted",
      "revenue": 75.00,
      "source": "App",
      "submitted_to_wellpoint_at": "2025-01-10T08:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /services
Create new service report.

**Permissions**: ServiceProvider, CaseManager

**Request**:
```json
{
  "client_id": "uuid",
  "fcs_program": "Housing",
  "service_date": "2025-01-10",
  "start_time": "10:00:00",
  "end_time": "11:00:00",
  "duration_minutes": 60,
  "place_of_service": "Client Home",
  "transcript": "Met with client at their home to discuss housing options...",
  "service_provider_signature_type": "AppSession",
  "source": "App"
}
```

**Response**:
```json
{
  "id": "uuid",
  "client_id": "uuid",
  "fcs_program": "Housing",
  "service_date": "2025-01-10",
  "duration_minutes": 60,
  "claim_status": "Draft",
  "compliant_note": "The client met with the case manager at their home...",
  "duplicate_flag": false,
  "out_of_date_flag": false,
  "created_at": "2025-01-10T11:05:00Z"
}
```

---

### GET /services/:id
Get service details.

**Response**:
```json
{
  "id": "uuid",
  "tenant_id": "uuid",
  "client_id": "uuid",
  "service_provider_id": "uuid",
  "fcs_program": "Housing",
  "service_date": "2025-01-10",
  "start_time": "10:00:00",
  "end_time": "11:00:00",
  "duration_minutes": 60,
  "place_of_service": "Client Home",
  "transcript": "Met with client at their home to discuss housing options...",
  "compliant_note": "The client met with the case manager...",
  "claim_status": "Submitted",
  "rejection_reason": null,
  "non_billable_flag": false,
  "duplicate_flag": false,
  "out_of_date_flag": false,
  "etr_related": false,
  "revenue": 75.00,
  "service_provider_signature_type": "AppSession",
  "source": "App",
  "submitted_to_wellpoint_at": "2025-01-10T15:00:00Z",
  "paid_date": null,
  "created_at": "2025-01-10T11:05:00Z"
}
```

---

### PUT /services/:id
Update service (before submission).

**Permissions**: Service creator (if Draft/Pending), Administrator

**Request**: Partial service object

**Response**: Updated service object

---

### POST /services/:id/submit
Submit service for review or to Wellpoint.

**Permissions**: ServiceProvider (own services), Administrator

**Response**:
```json
{
  "id": "uuid",
  "claim_status": "Pending Admin Review",
  "message": "Service submitted for admin review"
}
```

---

### POST /services/:id/approve
Approve service (admin review).

**Permissions**: Administrator

**Response**:
```json
{
  "id": "uuid",
  "claim_status": "Submitted",
  "submitted_to_wellpoint_at": "2025-01-10T16:00:00Z",
  "wellpoint_confirmation": "WP123456"
}
```

---

### POST /services/:id/reject
Reject service with reason.

**Permissions**: Administrator

**Request**:
```json
{
  "rejection_reason": "Missing client signature"
}
```

**Response**: Updated service with `claim_status=Rejected`

---

### GET /services/duplicates
Get list of duplicate services requiring resolution.

**Permissions**: ServiceProvider (own), Administrator, Manager

**Response**:
```json
{
  "data": [
    {
      "client_id": "uuid",
      "client_name": "John Doe",
      "service_date": "2025-01-10",
      "fcs_program": "Housing",
      "duplicates": [
        {
          "id": "uuid1",
          "service_provider_id": "uuid",
          "service_provider_name": "Jane Smith",
          "duration_minutes": 60,
          "created_at": "2025-01-10T11:00:00Z"
        },
        {
          "id": "uuid2",
          "service_provider_id": "uuid",
          "service_provider_name": "Bob Johnson",
          "duration_minutes": 45,
          "created_at": "2025-01-10T14:00:00Z"
        }
      ]
    }
  ]
}
```

---

### POST /services/:id/resolve-duplicate
Resolve duplicate service.

**Permissions**: Service creator, Administrator

**Request**:
```json
{
  "action": "mark_not_billable",
  "reason": "Defer to specialist service"
}
```

**Actions**: `mark_not_billable`, `mark_rejected`, `change_date`, `change_client`, `change_program`

**Response**: Updated service object

---

### POST /services/voicemail
Process voicemail service report (internal, called by telephony webhook).

**Request**:
```json
{
  "caller_phone": "+12065551234",
  "voicemail_url": "https://storage.../voicemail.mp3",
  "duration_seconds": 180,
  "timestamp": "2025-01-10T09:00:00Z"
}
```

**Response**:
```json
{
  "success": true,
  "service_id": "uuid",
  "message": "Service created in Draft status"
}
```

**Error Response** (if phone not verified):
```json
{
  "success": false,
  "error": "PHONE_NOT_VERIFIED",
  "message": "SMS sent with instructions"
}
```

---

### POST /services/email
Process email service report (internal, called by email ingress).

**Request**:
```json
{
  "from": "provider@org.com",
  "subject": "Service Report - John Doe - 01/10/2025",
  "body": "...",
  "timestamp": "2025-01-10T10:00:00Z"
}
```

**Response**: Similar to voicemail endpoint

---

## Assessments & Authorizations

### GET /assessments
List FCS assessments.

**Permissions**: CaseManager, Administrator, Manager

**Query Parameters**:
- `client_id`: Filter by client
- `type`: Filter by assessment type
- `fcs_program`: Filter by program
- `status`: Filter by status

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "client_name": "John Doe",
      "direction": "Outgoing",
      "type": "Initial Assessment",
      "fcs_program": "Housing",
      "confirmation_number": "WP20250110-001",
      "auth_period_start_date": "2025-01-05",
      "auth_period_end_date": "2025-07-05",
      "claim_units": 30,
      "status": "Authorized",
      "date_submitted": "2025-01-05"
    }
  ],
  "pagination": {...}
}
```

---

### POST /assessments
Submit FCS assessment to Wellpoint.

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "client_id": "uuid",
  "type": "Initial Assessment",
  "fcs_program": "Housing",
  "note": "Client meets eligibility criteria for Housing program"
}
```

**Response**:
```json
{
  "id": "uuid",
  "confirmation_number": "WP20250110-002",
  "status": "Pending",
  "date_submitted": "2025-01-10",
  "estimated_response_date": "2025-01-24"
}
```

---

### POST /assessments/wellpoint-upload
Upload and process Wellpoint Excel response.

**Permissions**: Administrator

**Request**: `multipart/form-data`
```
file: [Excel file]
```

**Response**:
```json
{
  "success": true,
  "processed_rows": 25,
  "updated_assessments": 23,
  "errors": [
    {
      "row": 12,
      "error": "Confirmation number not found: WP20250105-999"
    },
    {
      "row": 18,
      "error": "Invalid date format"
    }
  ],
  "notifications_sent": 23
}
```

---

### GET /etr-requests
List Exception to Rule requests.

**Permissions**: CaseManager, Administrator, Manager

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "client_name": "John Doe",
      "fcs_program": "Housing",
      "trigger_reason": "Units below 33%, 45 days remain in auth period",
      "status": "Pending Admin Approval",
      "created_at": "2025-01-09T10:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /etr-requests
Create ETR request.

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "client_id": "uuid",
  "fcs_program": "Housing",
  "trigger_reason": "Client requires additional support beyond initial allocation"
}
```

**Response**:
```json
{
  "id": "uuid",
  "client_id": "uuid",
  "fcs_program": "Housing",
  "status": "Draft",
  "draft_document_url": "https://storage.../etr_draft_uuid.pdf",
  "created_at": "2025-01-10T12:00:00Z"
}
```

---

### POST /etr-requests/:id/approve
Approve ETR request (case manager or admin approval).

**Permissions**: CaseManager (first approval), Administrator (final approval)

**Response**: Updated ETR with progressed status

---

### POST /etr-requests/:id/submit
Submit approved ETR to Wellpoint.

**Permissions**: Administrator

**Response**:
```json
{
  "id": "uuid",
  "status": "Submitted",
  "submitted_at": "2025-01-10T15:00:00Z",
  "confirmation_number": "ETR-WP20250110-001"
}
```

---

## Communication

### GET /clients/:client_id/discussions
Get discussion threads for client.

**Permissions**: Assigned providers, CaseManager, Administrator

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "client_id": "uuid",
      "parent_post_id": null,
      "content": "Client expressed interest in employment services",
      "author_id": "uuid",
      "author_name": "Jane Smith",
      "author_role": "CaseManager",
      "attachments": [],
      "tags": ["employment"],
      "created_at": "2025-01-09T14:00:00Z",
      "replies": [
        {
          "id": "uuid2",
          "parent_post_id": "uuid",
          "content": "I can follow up on employment resources",
          "author_id": "uuid3",
          "author_name": "Bob Johnson",
          "author_role": "ServiceProvider",
          "created_at": "2025-01-09T15:30:00Z"
        }
      ]
    }
  ]
}
```

---

### POST /clients/:client_id/discussions
Create new discussion post.

**Permissions**: Assigned providers, CaseManager

**Request**:
```json
{
  "content": "Client has been assigned stable housing as of today",
  "parent_post_id": null,
  "tags": ["housing", "milestone"]
}
```

**Response**: Created discussion post

---

### GET /clients/:client_id/documents
List documents for client.

**Permissions**: Assigned providers, CaseManager, Administrator, Auditor

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "file_name": "enrollment_form.pdf",
      "high_level_type": "Enrollment",
      "specific_type": "Initial Enrollment",
      "version": 1,
      "uploaded_by": "uuid",
      "uploaded_by_name": "Jane Smith",
      "created_at": "2025-01-05T10:00:00Z"
    },
    {
      "id": "uuid2",
      "file_name": "risk_assessment.pdf",
      "high_level_type": "Risk Factor",
      "specific_type": "Substance Use Disorder",
      "version": 1,
      "created_at": "2025-01-06T11:30:00Z"
    }
  ]
}
```

---

### POST /clients/:client_id/documents
Upload document for client.

**Permissions**: Assigned providers, CaseManager, Administrator

**Request**: `multipart/form-data`
```
file: [Document file]
high_level_type: "Risk Factor"
specific_type: "Mental Health Diagnosis"
supersedes_document_id: "uuid" (optional)
```

**Response**:
```json
{
  "id": "uuid",
  "client_id": "uuid",
  "file_name": "mental_health_assessment.pdf",
  "file_url": "https://storage.../uuid.pdf",
  "high_level_type": "Risk Factor",
  "specific_type": "Mental Health Diagnosis",
  "version": 1,
  "created_at": "2025-01-10T12:00:00Z"
}
```

---

### GET /documents/:id/download
Download document.

**Permissions**: Authorized users based on client access

**Response**: File download with Content-Disposition header

---

### GET /clients/:client_id/stability-plan
Get client's current stability plan.

**Permissions**: Assigned providers, CaseManager, Administrator

**Response**:
```json
{
  "id": "uuid",
  "client_id": "uuid",
  "version": 2,
  "content": "# Stability Plan for John Doe\n\n## Goals...",
  "status": "Finalized",
  "finalized_at": "2025-01-08T10:00:00Z",
  "finalized_by": "uuid",
  "finalized_by_name": "Jane Smith",
  "created_at": "2025-01-07T14:00:00Z"
}
```

---

### POST /clients/:client_id/stability-plan
Create or update stability plan.

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "content": "# Stability Plan\n\n## Goals\n- Secure stable housing\n- Gain employment",
  "status": "Draft"
}
```

**Response**: Created/updated stability plan

---

### POST /clients/:client_id/stability-plan/finalize
Finalize stability plan.

**Permissions**: CaseManager, Administrator

**Response**:
```json
{
  "id": "uuid",
  "status": "Finalized",
  "finalized_at": "2025-01-10T16:00:00Z"
}
```

---

## Resources

### GET /resources
List resources.

**Permissions**: All authenticated users

**Query Parameters**:
- `category`: Filter by category
- `service_area`: Filter by geographic area
- `tags`: Filter by tags
- `search`: Search name and description

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "King County Housing Authority",
      "description": "Provides affordable housing assistance",
      "category": "housing",
      "contact_info": {
        "email": "info@kcha.org",
        "phone": "+12065551000"
      },
      "url": "https://www.kcha.org",
      "location": "Seattle, WA",
      "service_area": ["King County"],
      "tags": ["housing", "emergency-shelter", "rental-assistance"],
      "active": true
    }
  ],
  "pagination": {...}
}
```

---

### POST /resources
Create new resource.

**Permissions**: Administrator, Manager

**Request**:
```json
{
  "name": "Workforce Development Center",
  "description": "Job training and placement services",
  "category": "employment",
  "contact_info": {
    "phone": "+12065552000",
    "email": "contact@wdc.org"
  },
  "url": "https://www.wdc.org",
  "location": "Tacoma, WA",
  "service_area": ["Pierce County"],
  "tags": ["employment", "job-training"]
}
```

**Response**: Created resource

---

## Analytics & Reporting

### GET /analytics/dashboard
Get dashboard metrics.

**Permissions**: All roles (data scoped by role)

**Query Parameters**:
- `date_from`, `date_to`: Date range
- `program`: Filter by FCS program
- `case_manager_id`: Filter by case manager (Manager/Leadership)

**Response**:
```json
{
  "period": {
    "start": "2025-01-01",
    "end": "2025-01-10"
  },
  "clients": {
    "total_active": 125,
    "total_onboarding": 15,
    "new_enrollments": 8,
    "newly_eligible": 12
  },
  "services": {
    "total_services": 350,
    "housing_services": 200,
    "employment_services": 150,
    "avg_services_per_client": 2.8
  },
  "claims": {
    "submitted": 180,
    "paid": 150,
    "pending": 30,
    "denied": 5,
    "total_revenue": 13500.00,
    "avg_turnaround_days": 12
  },
  "caseloads": {
    "avg_clients_per_case_manager": 7.2,
    "max_caseload": 8,
    "case_managers_at_capacity": 3
  },
  "compliance": {
    "on_time_claim_submission_rate": 0.92,
    "medicaid_review_completion_rate": 0.95,
    "wellpoint_sla_adherence": 0.88
  }
}
```

---

### GET /analytics/case-manager-performance
Get case manager performance metrics.

**Permissions**: Manager, Leadership, Administrator

**Response**:
```json
{
  "data": [
    {
      "case_manager_id": "uuid",
      "case_manager_name": "Jane Smith",
      "active_clients": 8,
      "total_services_this_month": 45,
      "claims_submitted": 40,
      "claims_paid": 35,
      "avg_claim_turnaround_days": 10,
      "revenue_generated": 3000.00,
      "client_retention_rate": 0.95
    }
  ]
}
```

---

### GET /analytics/financial-summary
Get financial summary.

**Permissions**: Leadership, Administrator

**Query Parameters**:
- `date_from`, `date_to`
- `program`
- `breakdown_by`: `month`, `quarter`, `case_manager`, `program`

**Response**:
```json
{
  "total_revenue": 75000.00,
  "total_contractor_costs": 15000.00,
  "net_revenue": 60000.00,
  "breakdown": [
    {
      "period": "2025-01",
      "revenue": 13500.00,
      "contractor_costs": 2700.00,
      "net": 10800.00,
      "claims_paid": 180
    }
  ],
  "by_program": {
    "Housing": {
      "revenue": 45000.00,
      "claims": 600
    },
    "Employment": {
      "revenue": 30000.00,
      "claims": 400
    }
  }
}
```

---

### GET /reports/wellpoint-required
Generate Wellpoint-required reports.

**Permissions**: Administrator, Manager

**Query Parameters**:
- `report_type`: Report template name
- `date_from`, `date_to`
- `format`: `pdf`, `excel`, `csv`

**Response**: File download or report data

---

### POST /reports/custom
Generate custom report.

**Permissions**: Administrator, Manager, Leadership

**Request**:
```json
{
  "name": "Q1 2025 Housing Services Summary",
  "date_from": "2025-01-01",
  "date_to": "2025-03-31",
  "filters": {
    "program": "Housing",
    "case_manager_ids": ["uuid1", "uuid2"]
  },
  "metrics": [
    "total_clients",
    "total_services",
    "claims_submitted",
    "claims_paid",
    "revenue"
  ],
  "format": "pdf"
}
```

**Response**:
```json
{
  "report_id": "uuid",
  "status": "generating",
  "estimated_completion": "2025-01-10T16:30:00Z"
}
```

---

### GET /reports/:report_id
Get generated report.

**Response**:
```json
{
  "report_id": "uuid",
  "name": "Q1 2025 Housing Services Summary",
  "status": "completed",
  "file_url": "https://storage.../report_uuid.pdf",
  "generated_at": "2025-01-10T16:25:00Z"
}
```

---

## AI Services

### POST /ai/transcribe
Transcribe audio to text.

**Permissions**: ServiceProvider, CaseManager

**Request**: `multipart/form-data`
```
audio: [Audio file]
language: "en-US" (optional)
```

**Response**:
```json
{
  "transcript": "I met with the client today at their apartment...",
  "confidence": 0.95,
  "duration_seconds": 120
}
```

---

### POST /ai/generate-note
Generate compliant progress note.

**Permissions**: ServiceProvider, CaseManager

**Request**:
```json
{
  "transcript": "Visited client at home, discussed housing options...",
  "client_id": "uuid",
  "service_date": "2025-01-10",
  "duration_minutes": 60,
  "place_of_service": "Client Home",
  "fcs_program": "Housing"
}
```

**Response**:
```json
{
  "compliant_note": "The client met with the case manager at their home for 60 minutes. The intervention focused on housing stability options. The client expressed interest in transitional housing and demonstrated understanding of next steps. The case manager will research available programs and follow up within one week."
}
```

---

### POST /ai/stability-plan
Generate stability plan from intake data.

**Permissions**: CaseManager, Administrator

**Request**:
```json
{
  "client_id": "uuid",
  "intake_data": {
    "housing_goals": "Find stable permanent housing",
    "employment_goals": "Secure part-time employment",
    "barriers": ["Mental health challenges", "Lack of transportation"],
    "strengths": ["Motivated", "Strong family support"]
  }
}
```

**Response**:
```json
{
  "stability_plan": "# Stability Plan for [Client]\n\n## Housing Goals\n...",
  "version": 1
}
```

---

### POST /ai/meeting-summary
Summarize meeting and extract action items.

**Permissions**: CaseManager, Administrator, Manager

**Request**:
```json
{
  "transcript": "Meeting transcript...",
  "meeting_type": "BiMonthly",
  "attendees": ["uuid1", "uuid2", "uuid3"]
}
```

**Response**:
```json
{
  "summary": "The bimonthly case conference covered 12 client cases...",
  "action_items": [
    "Jane to follow up with John Doe on housing application by 01/15",
    "Bob to schedule employment workshop for three clients by 01/20"
  ],
  "attendance_metrics": {
    "required_attendees": 5,
    "present": 5,
    "compliance": true
  }
}
```

---

### POST /ai/resource-query
Query AI resource assistant (Mira).

**Permissions**: All authenticated users

**Request**:
```json
{
  "query": "What emergency shelter options are available in King County for families?",
  "client_context": {
    "client_id": "uuid",
    "location": "Seattle, WA",
    "family_size": 4
  }
}
```

**Response**:
```json
{
  "response": "Based on your query, here are emergency shelter options for families in King County:\n\n1. **Mary's Place** - Emergency shelter for families...",
  "resources": [
    {
      "id": "uuid",
      "name": "Mary's Place",
      "category": "emergency-shelter",
      "contact_info": {...}
    },
    {
      "id": "uuid2",
      "name": "Salvation Army Family Shelter",
      "category": "emergency-shelter",
      "contact_info": {...}
    }
  ]
}
```

---

## Error Handling

### Error Response Format

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": [...],
    "request_id": "req_abc123",
    "timestamp": "2025-01-10T12:00:00Z"
  }
}
```

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET, PUT, PATCH |
| 201 | Created | Successful POST creating resource |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid request parameters |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate or conflicting resource |
| 422 | Unprocessable Entity | Validation errors |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |
| 502 | Bad Gateway | External integration failure |
| 503 | Service Unavailable | Temporary outage |

### Common Error Codes

- `AUTHENTICATION_REQUIRED`: No authentication token provided
- `INVALID_TOKEN`: Token is malformed or expired
- `INSUFFICIENT_PERMISSIONS`: User lacks required role/permission
- `TENANT_MISMATCH`: Resource doesn't belong to user's tenant
- `VALIDATION_ERROR`: Request validation failed
- `RESOURCE_NOT_FOUND`: Requested resource doesn't exist
- `DUPLICATE_RESOURCE`: Resource already exists
- `CAPACITY_EXCEEDED`: Caseload or limit exceeded
- `DUPLICATE_SERVICE`: Same-day service conflict
- `ELIGIBILITY_CHECK_FAILED`: ProviderOne API error
- `WELLPOINT_ERROR`: Wellpoint API error
- `AI_SERVICE_ERROR`: Gemini API error
- `RATE_LIMIT_EXCEEDED`: Too many requests

### Example Error Responses

**Validation Error**:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "date_of_birth",
        "message": "Date of birth is required",
        "code": "REQUIRED_FIELD"
      },
      {
        "field": "duration_minutes",
        "message": "Duration must be a multiple of 15",
        "code": "INVALID_VALUE"
      }
    ],
    "request_id": "req_abc123"
  }
}
```

**Permission Denied**:
```json
{
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "You do not have permission to perform this action",
    "details": {
      "required_role": "Administrator",
      "your_roles": ["CaseManager"]
    },
    "request_id": "req_abc123"
  }
}
```

**External Integration Error**:
```json
{
  "error": {
    "code": "WELLPOINT_ERROR",
    "message": "Failed to submit claim to Wellpoint",
    "details": {
      "wellpoint_error": "Invalid authorization number",
      "retry_allowed": true
    },
    "request_id": "req_abc123"
  }
}
```

---

## Webhooks

### Webhook Events

The system can send webhooks for key events:

- `client.created`
- `client.updated`
- `client.eligibility_verified`
- `service.submitted`
- `service.approved`
- `service.paid`
- `assessment.authorized`
- `assessment.denied`
- `etr.submitted`
- `etr.approved`

### Webhook Payload Format

```json
{
  "event": "client.eligibility_verified",
  "timestamp": "2025-01-10T12:00:00Z",
  "tenant_id": "uuid",
  "data": {
    "client_id": "uuid",
    "eligibility_status": "Eligible",
    "provider_one_response": {...}
  },
  "signature": "sha256=..."
}
```

### Webhook Configuration

Webhooks configured per tenant in OrgConfig or via API (future enhancement).

---

**API Version**: 1.0
**Last Updated**: 2025-01-10
**OpenAPI Spec**: Available at `/openapi.json`
