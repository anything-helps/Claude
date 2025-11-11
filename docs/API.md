# Pathfinders Client Management — API Reference

_Last updated: 2025-01-10_

The API is REST-first with JSON payloads, versioned under `/v1`. Requests require a Bearer token obtained after Google OAuth sign-in. All responses include a `correlation-id` header for audit traceability.

## 1. Conventions
- **Authentication**: `Authorization: Bearer <JWT>` signed with RS256.
- **Tenant scope**: `X-Tenant-ID` header required; validated against token claim.
- **Idempotency**: Mutating endpoints accept optional `Idempotency-Key` header.
- **Pagination**: Cursor-based (`?cursor=...&limit=50`). Defaults to 25, max 200.
- **Error format**:
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Client not found",
    "details": [{ "field": "client_id", "issue": "not_found" }]
  }
}
```

## 2. Authentication & Sessions
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| POST | `/v1/auth/exchange` | Exchange Google OAuth code for platform tokens (access + refresh). | Any invited user |
| POST | `/v1/auth/refresh` | Refresh expired access token (respect idle timeout). | Authenticated |
| POST | `/v1/auth/logout` | Invalidate session + revoke refresh token. | Authenticated |
| GET | `/v1/auth/sessions` | List active sessions for user (device, IP, issued_at). | Authenticated |

## 3. Tenant & Configuration
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/tenants/current` | Retrieve tenant metadata for current user. | Authenticated |
| GET | `/v1/org-config` | Fetch OrgConfig with caching headers. | CaseManager+ |
| PUT | `/v1/org-config` | Update OrgConfig (validates schema). | Administrator, AHSystemAdmin |
| POST | `/v1/org-config/emergency-mode/activate` | Activate emergency mode (requires reason). | Administrator |
| POST | `/v1/org-config/emergency-mode/deactivate` | Deactivate emergency mode. | Administrator |

## 4. Users & Teams
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/users` | List tenant users with filters (role, status, region). | Administrator, Manager, AHSystemAdmin |
| POST | `/v1/users` | Invite new user (assign roles, send Workspace invite). | Administrator, AHSystemAdmin |
| PATCH | `/v1/users/{user_id}` | Update roles, status, phone numbers. | Administrator |
| POST | `/v1/users/{user_id}/reset-mfa` | Trigger MFA reset workflow. | Administrator |
| GET | `/v1/teams` | List teams (supports `team_mode_enabled` guard). | CaseManager+ |
| POST | `/v1/teams` | Create team, assign members. | Administrator |
| PATCH | `/v1/teams/{team_id}` | Update membership, activate/deactivate. | Administrator |

## 5. Clients
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/clients` | Paginated caseload with filters (status, tags, region, risk flags). | CaseManager+, ServiceProvider (scoped) |
| POST | `/v1/clients` | Create client via enrollment form submission. | CaseManager |
| GET | `/v1/clients/{client_id}` | Retrieve client detail (scope enforced). | CaseManager+, ServiceProvider (limited fields) |
| PATCH | `/v1/clients/{client_id}` | Update demographic, program, status fields. | CaseManager (scoped), Administrator |
| POST | `/v1/clients/{client_id}/assign` | Assign case manager or team (caseload cap validated). | Administrator, Manager |
| POST | `/v1/clients/{client_id}/inactive` | Transition to inactive and launch disenrollment workflow. | CaseManager, Administrator |
| POST | `/v1/clients/{client_id}/death-report` | Record death event, capture required data, send notifications. | CaseManager+, Administrator |
| GET | `/v1/clients/{client_id}/summary` | Return computed `summarize_updates` metrics. | CaseManager+, Manager |
| GET | `/v1/clients/search` | Advanced search (name, DOB, ProviderOne, SSN hashed). | Administrator, Manager |

## 6. Enrollment & Intake
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| POST | `/v1/enrollments` | Submit enrollment draft (offline drafts sync). | CaseManager |
| POST | `/v1/enrollments/{draft_id}/submit` | Finalize enrollment, generate PDF, create client. | CaseManager |
| GET | `/v1/enrollments/{draft_id}` | Retrieve draft (encrypted fields). | CaseManager |
| POST | `/v1/clients/{client_id}/intake` | Submit intake form updates, trigger stability plan generation. | CaseManager |
| GET | `/v1/clients/{client_id}/stability-plan` | Fetch latest plan with version history. | CaseManager+, ServiceProvider (assigned) |

## 7. Eligibility & ProviderOne
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| POST | `/v1/clients/{client_id}/eligibility-check` | Trigger ProviderOne check (requires consent flag). | CaseManager, Administrator |
| GET | `/v1/clients/{client_id}/eligibility-status` | Retrieve last eligibility result + history. | CaseManager+, Auditor |
| GET | `/v1/eligibility/queue` | Pending ProviderOne requests + retry info. | Administrator, AHSystemAdmin |

## 8. Services & Claims
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/services` | Filtered service log (client, provider, status, date). | CaseManager+, ServiceProvider |
| POST | `/v1/services` | Create service draft (validates duplicates & timeliness). | ServiceProvider |
| PATCH | `/v1/services/{service_id}` | Update draft prior to submission. | ServiceProvider (creator) |
| POST | `/v1/services/{service_id}/submit` | Submit for review or Wellpoint submission. | ServiceProvider |
| POST | `/v1/services/{service_id}/admin-review` | Admin review updates + submit to Wellpoint. | Administrator |
| POST | `/v1/services/{service_id}/duplicate/resolve` | Resolve duplicate (change status). | Manager, Administrator |
| POST | `/v1/services/{service_id}/notes/regenerate` | Regenerate compliant note via Gemini with edited context. | ServiceProvider |
| GET | `/v1/services/{service_id}/audit` | Retrieve audit trail and API logs. | Administrator, Auditor |

## 9. Voicemail & Email Intake
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| POST | `/v1/intake/voicemail` | Webhook endpoint (secured) for voicemail provider. | System only |
| POST | `/v1/intake/email` | Secure email ingestion endpoint. | System only |
| GET | `/v1/intake/drafts` | List AI-created drafts awaiting provider action. | ServiceProvider |

## 10. ETR Workflow
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/etr` | List ETR requests filtered by status. | CaseManager+, Administrator |
| POST | `/v1/etr` | Create ETR draft (auto-populated). | System/ServiceProvider |
| PATCH | `/v1/etr/{etr_id}` | Update details prior to submission. | CaseManager |
| POST | `/v1/etr/{etr_id}/submit-case-manager` | Case Manager approval → routes to Admin. | CaseManager |
| POST | `/v1/etr/{etr_id}/submit-admin` | Admin approval → Wellpoint submission. | Administrator |
| POST | `/v1/etr/{etr_id}/decision` | Record Wellpoint response (Approved/Denied). | Administrator |

## 11. Assessments & Wellpoint Integration
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/assessments` | Paginated assessments (type, status, program). | CaseManager+, Administrator |
| POST | `/v1/assessments/wellpoint-upload` | Upload Wellpoint Excel file for parsing. | Administrator |
| GET | `/v1/assessments/{assessment_id}` | Retrieve assessment detail. | CaseManager+, Auditor |
| POST | `/v1/assessments/{assessment_id}/status` | Update status & auth dates from Wellpoint response. | Administrator |

## 12. Documents & Files
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/clients/{client_id}/documents` | List documents with filters (type, tags). | CaseManager+, ServiceProvider (assigned) |
| POST | `/v1/clients/{client_id}/documents` | Upload & classify document (auto converts to PDF). | CaseManager+, Administrator |
| GET | `/v1/documents/{document_id}` | Signed URL retrieval (time-bound). | Authorized roles |
| POST | `/v1/documents/{document_id}/supersede` | Upload new version referencing prior doc. | CaseManager+, Administrator |

## 13. Discussions & Case Notes
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/clients/{client_id}/discussions` | List threaded posts. | CaseManager+, ServiceProvider (if assigned), Auditor |
| POST | `/v1/clients/{client_id}/discussions` | Create top-level post. | CaseManager+, ServiceProvider |
| POST | `/v1/discussions/{post_id}/reply` | Reply to a discussion thread. | CaseManager+, ServiceProvider |
| DELETE | `/v1/discussions/{post_id}` | Soft delete post (with audit log). | Administrator |

## 14. Contact Attempts
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/clients/{client_id}/contact-attempts` | History of outreach efforts. | CaseManager+, ServiceProvider |
| POST | `/v1/clients/{client_id}/contact-attempts` | Create contact attempt entry. | CaseManager+, ServiceProvider |

## 15. Expense Reimbursements
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/expenses` | List expenses filtered by status, provider, client. | CaseManager+, Administrator |
| POST | `/v1/expenses` | Submit reimbursement request. | ServiceProvider, CaseManager |
| POST | `/v1/expenses/{expense_id}/approve` | Approve or deny with reason. | Manager, Administrator |
| POST | `/v1/expenses/{expense_id}/mark-paid` | Mark as paid (records payment metadata). | Administrator |

## 16. Scheduling & Reminders
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/sessions` | List scheduled sessions. | CaseManager+, ServiceProvider |
| POST | `/v1/sessions` | Create session (optionally send invites). | CaseManager+, ServiceProvider |
| PATCH | `/v1/sessions/{session_id}` | Update session info. | Creator or Manager |
| DELETE | `/v1/sessions/{session_id}` | Cancel session (records reason). | Creator or Administrator |
| GET | `/v1/sessions/{session_id}/ics` | Generate signed ICS file. | Authorized users |

## 17. Resources & Mira AI
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/resources` | Search resources (category, tags, geography). | Authenticated |
| POST | `/v1/resources` | Create tenant-specific resource. | Administrator |
| PATCH | `/v1/resources/{resource_id}` | Update resource metadata. | Administrator |
| POST | `/v1/mira/query` | Chat endpoint for Mira AI; enforces PHI minimization. | Authorized users |
| POST | `/v1/mira/recommendations` | Request resource recommendations for client (requires ROI). | CaseManager, ServiceProvider |

## 18. Case Conferences
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/case-conferences` | Calendar of meetings with filters. | CaseManager+, Specialist |
| POST | `/v1/case-conferences` | Schedule meeting per OrgConfig cadence. | Administrator |
| POST | `/v1/case-conferences/{meeting_id}/notes` | Upload transcript + trigger Gemini summary. | Facilitator (Manager/Admin) |
| POST | `/v1/case-conferences/{meeting_id}/attendance` | Record attendance & fidelity metrics. | Administrator, Manager |

## 19. Notifications & User Settings
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/notifications` | List in-app notifications (supports mark-as-read). | Authenticated |
| POST | `/v1/notifications/{notification_id}/ack` | Acknowledge notification (required for emergency mode). | Authenticated |
| GET | `/v1/user-settings` | Retrieve user settings. | Authenticated |
| PATCH | `/v1/user-settings` | Update preferences (respect org minimums). | Authenticated |

## 20. Analytics & Reporting
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/analytics/dashboard` | Aggregated metrics based on role (de-identified for Leadership). | Manager+, Leadership |
| GET | `/v1/analytics/claims-efficiency` | Time to submission vs payment metrics. | Manager+, Administrator |
| GET | `/v1/analytics/contractor-engagement` | Services per contractor, attendance, coverage. | Manager+, Administrator |
| GET | `/v1/analytics/compliance` | On-time submissions, duplicate resolution time. | Administrator, Auditor |
| GET | `/v1/reports/wellpoint` | Generate Wellpoint-formatted report (PDF/CSV). | Administrator |

## 21. Audit & Compliance
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| GET | `/v1/audit/logs` | Query audit events (entity, user, date range). | Auditor, Administrator, AHSystemAdmin |
| GET | `/v1/api-request-logs` | View sanitized external API logs. | Administrator, AHSystemAdmin |
| POST | `/v1/audit/export` | Initiate export job to secure Cloud Storage. | AHSystemAdmin |

## 22. Administrative Tools
| Method | Path | Description | Roles |
| --- | --- | --- | --- |
| POST | `/v1/admin/cache/flush` | Flush OrgConfig/User cache for tenant (audit logged). | AHSystemAdmin |
| POST | `/v1/admin/feature-flags` | Update feature flag toggles. | AHSystemAdmin |
| GET | `/v1/admin/health` | System health & dependency checks. | Administrator |

## 23. Webhooks & Callbacks
| Integration | Endpoint | Security |
| --- | --- | --- |
| Telephony | `/v1/intake/voicemail` | HMAC signature, source IP allowlist |
| Email Ingest | `/v1/intake/email` | Mutual TLS, DKIM/DMARC validation |
| Wellpoint Callback | `/v1/integrations/wellpoint/callback` | Mutual TLS, payload signature |
| ProviderOne | `/v1/integrations/providerone/callback` | OAuth2 client credentials, request signing |

## 24. Rate Limits
- Auth endpoints: 10 requests/minute/IP.
- Client data endpoints: 100 requests/minute/user with adaptive throttling.
- AI endpoints: 30 requests/minute/user, 1,000/day/tenant.
- Webhooks: burst 30/sec with queueing; rejections logged and alerted.

## 25. Error Codes (Selected)
| Code | HTTP | Description |
| --- | --- | --- |
| `ACCESS_DENIED` | 403 | Role or tenant scope violation |
| `CAPACITY_EXCEEDED` | 409 | Caseload cap reached for case manager |
| `DUPLICATE_SERVICE` | 409 | Service violates one-per-day rule |
| `ELIGIBILITY_PENDING` | 202 | Eligibility check still processing |
| `OUT_OF_DATE` | 422 | Service submitted beyond allowed window |
| `REQUIRES_SIGNATURE` | 428 | Digital signature missing |
| `EMERGENCY_MODE_REQUIRED` | 428 | Region assignment missing during emergency mode |
| `VALIDATION_ERROR` | 400 | Input validation failure |
| `INTEGRATION_FAILURE` | 502 | External API returned error |

## 26. SDK & Client Libraries
- **Flutter**: Retrofit-based client generated via OpenAPI; integrates with Riverpod for state management.
- **Node/TypeScript**: Internal CLI tooling uses Axios + service account credentials for automation.
- **Audit Exporter**: Signed URL retrieval via short-lived service account tokens.

## 27. Versioning & Deprecation
- Breaking changes increment major version (`/v2`).
- Deprecation notices issued 90 days in advance via `/v1/notifications` and admin email.
- Old versions kept for 180 days after GA of new version unless security risk.

## 28. References
- [Architecture](ARCHITECTURE.md)
- [Database Schema](DATABASE.md)
- [Workflows](WORKFLOWS.md)
- [Security](SECURITY.md)
