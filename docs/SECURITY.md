# Pathfinders Client Management System - Security Guide

## Table of Contents
1. [Overview](#overview)
2. [HIPAA Compliance](#hipaa-compliance)
3. [Authentication & Authorization](#authentication--authorization)
4. [Data Encryption](#data-encryption)
5. [Network Security](#network-security)
6. [Audit Logging](#audit-logging)
7. [Access Controls](#access-controls)
8. [Data Retention & Deletion](#data-retention--deletion)
9. [Incident Response](#incident-response)
10. [Security Best Practices](#security-best-practices)
11. [Compliance Checklist](#compliance-checklist)

---

## Overview

The Pathfinders Client Management System is designed to be HIPAA-compliant from the ground up. This document outlines all security measures, policies, and procedures implemented to protect Protected Health Information (PHI) and Personally Identifiable Information (PII).

### Security Principles

1. **Defense in Depth**: Multiple layers of security controls
2. **Least Privilege**: Users and systems have minimum necessary access
3. **Zero Trust**: Verify every request, never assume trust
4. **Encryption Everywhere**: Data encrypted at rest and in transit
5. **Audit Everything**: Comprehensive logging of all sensitive operations
6. **Secure by Default**: Security-first design and configuration

---

## HIPAA Compliance

### HIPAA Security Rule Requirements

The system implements all required safeguards under the HIPAA Security Rule:

#### Administrative Safeguards

✅ **Security Management Process**
- Risk analysis conducted annually
- Risk management procedures documented
- Sanction policy for violations
- Information system activity review (audit logs)

✅ **Assigned Security Responsibility**
- Designated Security Officer
- Clear roles and responsibilities
- Security training requirements

✅ **Workforce Security**
- Authorization and supervision procedures
- Workforce clearance procedures
- Termination procedures (access revocation)

✅ **Information Access Management**
- Isolating healthcare clearinghouse functions (N/A)
- Access authorization
- Access establishment and modification

✅ **Security Awareness and Training**
- Security reminders
- Protection from malicious software
- Log-in monitoring
- Password management

✅ **Security Incident Procedures**
- Response and reporting procedures
- Incident response team
- Documented incident response plan

✅ **Contingency Plan**
- Data backup plan (automated daily backups)
- Disaster recovery plan (4-hour RTO)
- Emergency mode operation plan
- Testing and revision procedures
- Applications and data criticality analysis

✅ **Evaluation**
- Periodic technical and non-technical evaluation
- Security posture assessment
- Penetration testing annually

✅ **Business Associate Agreement**
- BAA tracking in system (User.baaSigned)
- BAA templates and management
- Vendor due diligence

#### Physical Safeguards

✅ **Facility Access Controls**
- Contingency operations (cloud infrastructure)
- Facility security plan (GCP security)
- Access control and validation procedures
- Maintenance records

✅ **Workstation Use**
- Workstation security policies
- Screen lock requirements
- Clean desk policy

✅ **Workstation Security**
- Physical safeguards for workstations
- Device encryption requirements

✅ **Device and Media Controls**
- Disposal procedures (secure deletion)
- Media re-use procedures
- Accountability (tracking)
- Data backup and storage

#### Technical Safeguards

✅ **Access Control**
- Unique user identification (Google OAuth + JWT)
- Emergency access procedure (AHSystemAdmin override)
- Automatic logoff (configurable timeouts)
- Encryption and decryption (KMS)

✅ **Audit Controls**
- Comprehensive audit logging (AuditLog table)
- Immutable logs
- 7-year retention
- Real-time monitoring

✅ **Integrity**
- Mechanism to authenticate ePHI
- Checksums and integrity verification
- Change detection

✅ **Person or Entity Authentication**
- Google Workspace OAuth
- Multi-factor authentication support
- Session management

✅ **Transmission Security**
- TLS 1.2+ for all communications
- VPN for administrative access
- Encrypted email for PHI transmission

---

## Authentication & Authorization

### Authentication Flow

```
1. User initiates login
2. Redirect to Google OAuth
3. User authenticates with Google Workspace
4. Verify email domain against OrgConfig.google_workspace_domains
5. Generate JWT with claims (user_id, tenant_id, roles)
6. Return access token (2-8 hours) + refresh token (7 days)
7. Store tokens securely (backend: Redis, frontend: Secure Storage)
```

### JWT Token Structure

```json
{
  "sub": "user-uuid",
  "email": "user@org.com",
  "tenant_id": "tenant-uuid",
  "roles": ["CaseManager", "ServiceProvider"],
  "iat": 1704902400,
  "exp": 1704910400,
  "iss": "pathfinders-api",
  "jti": "unique-token-id"
}
```

### Token Security

- **Algorithm**: RS256 (asymmetric signing)
- **Key Rotation**: Every 90 days
- **Revocation**: Redis blacklist + DB tracking
- **Refresh**: Automatic with refresh token
- **Expiry**: Enforced strictly, no grace period

### Role-Based Access Control (RBAC)

#### Role Hierarchy

```
AHSystemAdmin (global, cross-tenant)
  ↓
Administrator (tenant-wide access)
  ↓
Manager (supervised scope)
  ↓
CaseManager (assigned clients)
  ↓
ServiceProvider (assigned clients, limited PHI)
  ↓
Leadership (aggregated metrics only)
  ↓
Auditor (read-only audit access)
```

#### Permission Enforcement

**Server-Side Enforcement (REQUIRED)**:
```typescript
// Every API endpoint
async function checkPermission(req, res, next) {
  const { user, tenant_id } = req.auth; // From JWT
  const { client_id } = req.params;

  // 1. Verify tenant isolation
  if (user.tenant_id !== tenant_id) {
    throw new ForbiddenError("Tenant mismatch");
  }

  // 2. Verify role permissions
  if (!hasPermission(user.roles, req.route, req.method)) {
    throw new ForbiddenError("Insufficient permissions");
  }

  // 3. Verify scope (client assignment)
  if (!hasClientAccess(user, client_id)) {
    throw new ForbiddenError("Client access denied");
  }

  next();
}
```

**Client-Side Enforcement (UI only)**:
- UI hides/disables unauthorized actions
- Never rely on client-side checks for security
- Always validate on server

### Session Management

**Mobile Sessions**:
- Duration: 8 hours
- Refresh: Automatic with refresh token
- Idle timeout: 30 minutes (configurable)

**Web Sessions**:
- Duration: 2 hours
- Refresh: Automatic with refresh token
- Idle timeout: 15 minutes (configurable)

**Session Security**:
- Secure, HTTP-only cookies (web)
- Encrypted secure storage (mobile)
- Session fixation prevention
- Concurrent session limits (3 per user)

---

## Data Encryption

### Encryption at Rest

**Database Encryption**:
- **Provider**: Google Cloud SQL automatic encryption
- **Algorithm**: AES-256
- **Key Management**: Google-managed keys
- **Backup Encryption**: Same keys as primary data

**Application-Layer Encryption**:

Sensitive fields encrypted before storing in database:

```typescript
// Fields requiring application-layer encryption
const sensitiveFields = {
  'Client.ssnEncrypted': 'SSN',
  'User.password': 'Password (if applicable)',
  // Add other sensitive fields as needed
};

// Encryption process
async function encryptField(plaintext: string, fieldType: string): Promise<Buffer> {
  const kmsClient = new KeyManagementServiceClient();
  const keyName = getKeyNameForFieldType(fieldType); // e.g., 'ssn-encryption-key'

  const [encryptResponse] = await kmsClient.encrypt({
    name: keyName,
    plaintext: Buffer.from(plaintext, 'utf8'),
  });

  return encryptResponse.ciphertext;
}

// Decryption process
async function decryptField(ciphertext: Buffer, fieldType: string): Promise<string> {
  const kmsClient = new KeyManagementServiceClient();
  const keyName = getKeyNameForFieldType(fieldType);

  const [decryptResponse] = await kmsClient.decrypt({
    name: keyName,
    ciphertext: ciphertext,
  });

  return decryptResponse.plaintext.toString('utf8');
}
```

**Document Encryption**:
- **Provider**: Google Cloud Storage
- **Algorithm**: AES-256
- **Key Management**: Customer-managed encryption keys (CMEK)
- **Per-Tenant Keys**: Optional for additional isolation

**Local Storage Encryption (Mobile)**:
- **Hive Database**: Encrypted with AES-256
- **Secure Storage**: OS-level keychain (iOS) / KeyStore (Android)
- **Key Derivation**: PBKDF2 with device-specific salt

### Encryption in Transit

**TLS Configuration**:
- **Version**: TLS 1.2 minimum, TLS 1.3 preferred
- **Cipher Suites**: Modern, secure ciphers only
- **Certificate**: Valid, trusted certificate authority
- **HSTS**: HTTP Strict Transport Security enabled
- **Certificate Pinning**: Mobile apps (production)

**TLS Cipher Suites (Allowed)**:
```
TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256
TLS_AES_128_GCM_SHA256 (TLS 1.3)
TLS_AES_256_GCM_SHA384 (TLS 1.3)
TLS_CHACHA20_POLY1305_SHA256 (TLS 1.3)
```

**Weak Cipher Suites (Disabled)**:
```
All SSLv2, SSLv3, TLS 1.0, TLS 1.1
RC4
3DES
MD5
Export ciphers
NULL ciphers
```

### Key Management

**Google Cloud KMS**:
- **Key Hierarchy**:
  - Root keys: Hardware Security Module (HSM) backed
  - Data Encryption Keys (DEK): Per-resource encryption
  - Key Encryption Keys (KEK): Encrypt DEKs
- **Key Rotation**: Automatic every 90 days
- **Key Access**: IAM-controlled, audit-logged
- **Key Backup**: Automatic, encrypted backups

**Key Access Policies**:
```json
{
  "bindings": [
    {
      "role": "roles/cloudkms.cryptoKeyEncrypterDecrypter",
      "members": [
        "serviceAccount:pathfinders-backend@project-id.iam.gserviceaccount.com"
      ],
      "condition": {
        "title": "Restrict to production",
        "expression": "request.auth.claims.environment == 'production'"
      }
    }
  ]
}
```

---

## Network Security

### Cloud Architecture Security

**VPC (Virtual Private Cloud)**:
- Private network for all resources
- Firewall rules restricting access
- No public IPs for databases
- Private Google Access enabled

**Firewall Rules**:
```yaml
# Ingress Rules
- Allow HTTPS (443) from anywhere to Load Balancer
- Allow SSH (22) from specific IP ranges (admin only)
- Deny all other inbound traffic

# Egress Rules
- Allow outbound to ProviderOne API (specific IPs)
- Allow outbound to Wellpoint API (specific IPs)
- Allow outbound to Google services
- Log all denied connections
```

**Load Balancer**:
- **Type**: Google Cloud Load Balancing
- **SSL Termination**: At load balancer
- **DDoS Protection**: Google Cloud Armor
- **Rate Limiting**: Per-IP and per-tenant
- **Health Checks**: Backend health monitoring

**Cloud Armor (Web Application Firewall)**:
- **OWASP Top 10 Protection**
- **Rate Limiting**: 10,000 requests/hour per tenant
- **Geo-blocking**: Restrict to US (configurable)
- **Bot Protection**: Managed challenge for suspicious traffic
- **Custom Rules**: Block known malicious IPs

### API Security

**Rate Limiting**:
```typescript
// Per-tenant rate limits
const tenantRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10000,
  keyGenerator: (req) => req.auth.tenant_id,
  handler: (req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests from this tenant',
      },
    });
  },
});

// Per-user rate limits
const userRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 1000,
  keyGenerator: (req) => req.auth.user_id,
});

// AI service rate limits (more restrictive)
const aiRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => req.auth.user_id,
});
```

**Request Validation**:
- **Input Validation**: Joi or Zod schemas for all inputs
- **Output Sanitization**: Remove sensitive data before response
- **Content-Type Validation**: Enforce expected content types
- **Request Size Limits**: Max 10MB for uploads, 1MB for JSON

**Security Headers**:
```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.pathfinders.anything-helps.org"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  referrerPolicy: { policy: 'same-origin' },
  xssFilter: true,
}));
```

---

## Audit Logging

### What to Log

**All audit logs must include**:
- Timestamp (ISO 8601 with timezone)
- User ID (who performed the action)
- Tenant ID (which organization)
- Action type (CREATE, READ, UPDATE, DELETE, etc.)
- Entity type (Client, Service, User, etc.)
- Entity ID (specific record)
- IP address
- User agent
- Request ID (correlation)
- Result (SUCCESS, FAILURE, PARTIAL)
- Changes (before/after values for updates)

### Audit Events

**Authentication**:
- LOGIN: Successful login
- LOGIN_FAILED: Failed login attempt
- LOGOUT: User-initiated logout
- TOKEN_REFRESH: Refresh token used
- SESSION_EXPIRED: Automatic session expiration

**PHI/PII Access**:
- CLIENT_VIEW: Viewing client details
- CLIENT_SSN_ACCESS: Accessing encrypted SSN
- DOCUMENT_VIEW: Viewing document
- DOCUMENT_DOWNLOAD: Downloading document

**Data Modifications**:
- CLIENT_CREATE: New client enrollment
- CLIENT_UPDATE: Client data changed
- SERVICE_CREATE: Service report submitted
- SERVICE_UPDATE: Service report modified
- SERVICE_DELETE: Service report deleted (soft delete)

**Administrative Actions**:
- USER_CREATE: New user invited
- USER_UPDATE: User details or roles changed
- USER_DELETE: User deactivated
- CONFIG_UPDATE: Org configuration changed
- PERMISSION_CHANGE: Role or permission modified

**External API Calls**:
- PROVIDERONE_CHECK: Eligibility verification
- WELLPOINT_SUBMIT: Claim submission
- GEMINI_REQUEST: AI service usage

### Audit Log Implementation

```typescript
// Audit log service
class AuditService {
  async log(event: AuditEvent): Promise<void> {
    const auditLog = await prisma.auditLog.create({
      data: {
        timestamp: new Date(),
        tenantId: event.tenantId,
        userId: event.userId,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId,
        result: event.result,
        changes: event.changes,
        metadata: event.metadata,
      },
    });

    // Also send to Cloud Logging for real-time monitoring
    await cloudLogging.write({
      severity: 'INFO',
      resource: { type: 'cloud_run_revision' },
      jsonPayload: auditLog,
    });
  }
}

// Middleware to audit PHI access
function auditPHIAccess(req, res, next) {
  const originalJson = res.json;
  res.json = function(data) {
    // Log after successful response
    if (res.statusCode === 200 && containsPHI(req.route)) {
      auditService.log({
        tenantId: req.auth.tenant_id,
        userId: req.auth.user_id,
        action: 'CLIENT_VIEW',
        entityType: 'Client',
        entityId: req.params.client_id,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        requestId: req.id,
        result: 'SUCCESS',
      });
    }
    return originalJson.call(this, data);
  };
  next();
}
```

### Log Retention

- **Active Logs**: 90 days in database (fast access)
- **Archive**: 7 years in Cloud Storage (HIPAA requirement)
- **Format**: JSON Lines (.jsonl) compressed with gzip
- **Immutability**: Write-once, no updates or deletes allowed
- **Access**: AHSystemAdmin and Auditor roles only

### Log Monitoring and Alerting

**Real-Time Alerts**:
- Multiple failed login attempts (5 in 10 minutes)
- PHI access outside business hours
- Bulk data exports
- Configuration changes
- User role escalations
- Unusual API activity

**Alerting Channels**:
- Email: Security team
- SMS: On-call engineer
- Slack: #security-alerts channel
- PagerDuty: Critical incidents

---

## Access Controls

### Principle of Least Privilege

**Role Permissions Matrix**:

| Action                     | CM | SP | Admin | Mgr | Lead | Audit | AH |
|----------------------------|----|----|-------|-----|------|-------|----|
| View assigned clients      | ✅ | ✅ | ✅    | ✅  | ❌   | ✅    | ✅ |
| View all clients           | ❌ | ❌ | ✅    | ✅  | ❌   | ✅    | ✅ |
| Create client              | ✅ | ❌ | ✅    | ✅  | ❌   | ❌    | ✅ |
| Update client (basic)      | ✅ | ❌ | ✅    | ✅  | ❌   | ❌    | ✅ |
| Update client (SSN)        | ❌ | ❌ | ✅    | ❌  | ❌   | ❌    | ✅ |
| View client SSN            | ❌ | ❌ | ✅*   | ❌  | ❌   | ✅*   | ✅ |
| Submit service report      | ✅ | ✅ | ✅    | ✅  | ❌   | ❌    | ✅ |
| Approve service report     | ❌ | ❌ | ✅    | ✅  | ❌   | ❌    | ✅ |
| View aggregated metrics    | ❌ | ❌ | ✅    | ✅  | ✅   | ❌    | ✅ |
| Manage users               | ❌ | ❌ | ✅    | ❌  | ❌   | ❌    | ✅ |
| Change org config          | ❌ | ❌ | ✅    | ❌  | ❌   | ❌    | ✅ |
| View audit logs            | ❌ | ❌ | ✅*   | ❌  | ❌   | ✅    | ✅ |

\* = Logged and reviewed
CM = CaseManager, SP = ServiceProvider, Mgr = Manager, Lead = Leadership, AH = AHSystemAdmin

### Scope-Based Access

**Client Scope**:
```typescript
// CaseManager and ServiceProvider: Only assigned clients
function getClientScope(user: User): string[] {
  if (hasRole(user, 'AHSystemAdmin')) {
    return 'all'; // All tenants
  }
  if (hasRole(user, ['Administrator', 'Manager', 'Auditor'])) {
    return { tenant: user.tenant_id }; // All clients in tenant
  }
  if (hasRole(user, 'Leadership')) {
    return { tenant: user.tenant_id, aggregated: true }; // Aggregated only
  }
  // CaseManager, ServiceProvider
  return {
    tenant: user.tenant_id,
    clients: getAssignedClients(user),
  };
}

// Database query with scope
async function getClients(user: User) {
  const scope = getClientScope(user);

  return prisma.client.findMany({
    where: {
      tenantId: scope.tenant,
      ...(scope.clients && { id: { in: scope.clients } }),
      deletedAt: null,
    },
  });
}
```

### Multi-Tenant Isolation

**Tenant ID Enforcement**:
```typescript
// Middleware: Inject tenant ID into all queries
prisma.$use(async (params, next) => {
  const user = getRequestUser();

  // Skip for AHSystemAdmin
  if (user.role === 'AHSystemAdmin') {
    return next(params);
  }

  // Inject tenant_id filter
  if (params.action === 'findMany' || params.action === 'findFirst') {
    params.args.where = {
      ...params.args.where,
      tenantId: user.tenant_id,
    };
  }

  // Validate tenant_id on creates/updates
  if (params.action === 'create' || params.action === 'update') {
    if (params.args.data.tenantId !== user.tenant_id) {
      throw new Error('Tenant ID mismatch');
    }
  }

  return next(params);
});
```

### Time-Based Access Controls

**Business Hours Restrictions** (optional per org):
```typescript
// Configurable per tenant
const orgConfig = {
  restrictAccessToBusinessHours: true,
  businessHours: {
    timezone: 'America/Los_Angeles',
    monday: { start: '08:00', end: '17:00' },
    tuesday: { start: '08:00', end: '17:00' },
    wednesday: { start: '08:00', end: '17:00' },
    thursday: { start: '08:00', end: '17:00' },
    friday: { start: '08:00', end: '17:00' },
    saturday: null,
    sunday: null,
  },
  emergencyOverride: ['Administrator', 'AHSystemAdmin'],
};

// Middleware
function checkBusinessHours(req, res, next) {
  const config = getOrgConfig(req.auth.tenant_id);
  if (!config.restrictAccessToBusinessHours) return next();

  const now = moment().tz(config.businessHours.timezone);
  const day = now.format('dddd').toLowerCase();
  const time = now.format('HH:mm');

  const hours = config.businessHours[day];
  if (!hours || time < hours.start || time > hours.end) {
    if (config.emergencyOverride.some(role => req.auth.roles.includes(role))) {
      auditService.log({
        ...req.auth,
        action: 'ACCESS_OUTSIDE_BUSINESS_HOURS',
        result: 'SUCCESS',
      });
      return next();
    }
    return res.status(403).json({
      error: 'Access restricted to business hours',
    });
  }
  next();
}
```

---

## Data Retention & Deletion

### Data Lifecycle

**Active Data**:
- **Clients**: Active and Inactive status
- **Services**: All submitted services
- **Documents**: All uploaded documents
- **Retention**: Indefinite while client is active

**Archived Data**:
- **Trigger**: Client inactive for 2+ years with no pending claims
- **Storage**: Cloud Storage (cold storage)
- **Access**: Restore on request (24-hour SLA)
- **Retention**: 7 years from last service date (HIPAA)

**Deleted Data**:
- **Trigger**: 7 years after last service OR explicit deletion request
- **Process**: Secure deletion (overwrite + verify)
- **Audit**: Deletion logged and retained

### Soft Deletes

All records use soft deletes (`deleted_at` timestamp) for recoverability:

```typescript
// Soft delete
await prisma.client.update({
  where: { id: clientId },
  data: { deletedAt: new Date() },
});

// Queries automatically filter out soft-deleted records
await prisma.client.findMany({
  where: { deletedAt: null },
});

// Hard delete (only for compliance or explicit request)
// Requires Administrator approval and audit logging
await prisma.client.delete({
  where: { id: clientId },
});
```

### Right to Deletion (HIPAA/Privacy)

**Client Data Deletion Request Process**:
1. Client or legal representative submits written request
2. Administrator reviews and approves
3. System generates deletion report (what will be deleted)
4. 30-day waiting period (allow for dispute)
5. Execute deletion:
   - Soft delete client record
   - Anonymize associated records (services, notes)
   - Delete documents from storage
   - Retain minimal audit trail (dates, no PHI)
6. Provide confirmation to requester
7. Log entire process for compliance

**Anonymization**:
```typescript
async function anonymizeClient(clientId: string) {
  await prisma.$transaction(async (tx) => {
    // Anonymize client record
    await tx.client.update({
      where: { id: clientId },
      data: {
        firstName: 'REDACTED',
        lastName: 'REDACTED',
        dateOfBirth: null,
        ssnEncrypted: null,
        phoneNumber: null,
        emailAddress: null,
        streetAddress1: null,
        deletedAt: new Date(),
      },
    });

    // Anonymize service reports
    await tx.service.updateMany({
      where: { clientId },
      data: {
        transcript: 'REDACTED',
        compliantNote: 'REDACTED',
      },
    });

    // Delete documents
    const documents = await tx.document.findMany({
      where: { clientId },
    });
    for (const doc of documents) {
      await deleteFromStorage(doc.fileUrl);
    }
    await tx.document.deleteMany({
      where: { clientId },
    });

    // Retain audit log with minimal info
    await tx.auditLog.create({
      data: {
        action: 'CLIENT_ANONYMIZED',
        entityType: 'Client',
        entityId: clientId,
        result: 'SUCCESS',
        metadata: { reason: 'Right to deletion request' },
      },
    });
  });
}
```

---

## Incident Response

### Incident Classification

**Severity Levels**:

| Level    | Definition                                 | Examples                                      | Response Time |
|----------|--------------------------------------------|-----------------------------------------------|---------------|
| Critical | Breach of PHI/PII affecting 500+ records  | Database exposed, unauthorized access         | 15 minutes    |
| High     | Breach of PHI/PII affecting <500 records  | Unauthorized access to client records         | 1 hour        |
| Medium   | Security vulnerability with no breach     | Misconfiguration, weak password               | 4 hours       |
| Low      | Potential risk, no immediate impact       | Failed login attempts, suspicious activity    | 24 hours      |

### Incident Response Process

**Phase 1: Detection & Analysis** (0-30 minutes)
1. **Detect**: Alert triggered or reported
2. **Assess**: Determine severity and scope
3. **Notify**: Alert incident response team
4. **Document**: Begin incident log

**Phase 2: Containment** (30 minutes - 2 hours)
1. **Isolate**: Contain affected systems
2. **Preserve**: Snapshot for forensics
3. **Mitigate**: Stop ongoing breach
4. **Communicate**: Notify stakeholders

**Phase 3: Eradication** (2-12 hours)
1. **Root Cause**: Identify vulnerability
2. **Remove**: Eliminate threat
3. **Patch**: Fix vulnerability
4. **Verify**: Confirm threat removed

**Phase 4: Recovery** (12-48 hours)
1. **Restore**: Bring systems back online
2. **Monitor**: Watch for re-occurrence
3. **Validate**: Test all systems
4. **Resume**: Normal operations

**Phase 5: Post-Incident** (48 hours - 2 weeks)
1. **Review**: Post-mortem meeting
2. **Report**: Incident report completed
3. **Improve**: Update procedures
4. **Train**: Staff training on lessons learned

### Breach Notification

**HIPAA Breach Notification Rule**:

**Triggers**:
- Unauthorized acquisition, access, use, or disclosure of PHI
- Compromises security or privacy of PHI
- Affects 1 or more individuals

**Notification Requirements**:

**<500 Individuals**:
- Individuals: Within 60 days
- HHS: Annual report
- Media: Not required

**500+ Individuals**:
- Individuals: Within 60 days
- HHS: Within 60 days
- Media: Prominent media outlets, without unreasonable delay

**Notification Content**:
- Description of breach
- Types of PHI involved
- Steps individuals should take
- Mitigation efforts
- Contact information

### Incident Response Team

**Roles**:
- **Incident Commander**: Overall responsibility
- **Security Officer**: Technical investigation
- **Privacy Officer**: HIPAA compliance
- **Legal Counsel**: Legal obligations
- **Communications**: Internal/external comms
- **IT Operations**: System restoration

**Contact Info**: (Maintained internally, not in public docs)

---

## Security Best Practices

### For Developers

✅ **DO:**
- Use parameterized queries (Prisma ORM)
- Validate all inputs server-side
- Sanitize all outputs
- Use secure dependencies (npm audit)
- Review code for security issues
- Use environment variables for secrets
- Log security events
- Test authentication and authorization
- Use TypeScript for type safety
- Follow principle of least privilege

❌ **DON'T:**
- Commit secrets to git
- Log PHI/PII in application logs
- Trust client-side validation
- Use weak encryption
- Disable security features
- Expose stack traces to users
- Use deprecated dependencies
- Store passwords in plaintext
- Bypass security checks in development

### For System Administrators

✅ **DO:**
- Keep all systems patched and updated
- Use strong, unique passwords
- Enable MFA for all accounts
- Monitor audit logs regularly
- Review access controls quarterly
- Backup data regularly and test restores
- Conduct security awareness training
- Perform regular security audits
- Document all security incidents
- Maintain incident response plan

❌ **DON'T:**
- Share credentials
- Use default passwords
- Disable firewall rules
- Grant excessive permissions
- Ignore security alerts
- Delay security updates
- Access production from personal devices
- Store unencrypted backups
- Modify audit logs

### For End Users

✅ **DO:**
- Use strong, unique passwords
- Enable two-factor authentication
- Lock your workstation when away
- Report suspicious activity
- Complete HIPAA training annually
- Sign BAA before accessing system
- Verify patient identity before sharing PHI
- Use secure networks (no public WiFi)
- Keep devices updated
- Logout when done

❌ **DON'T:**
- Share your credentials
- Write down passwords
- Use personal email for PHI
- Access PHI on personal devices
- Leave PHI visible on screen
- Email PHI without encryption
- Use weak passwords
- Click suspicious links
- Discuss PHI in public
- Ignore security warnings

---

## Compliance Checklist

### Pre-Launch Security Audit

**Infrastructure**:
- [ ] All systems behind firewall
- [ ] TLS 1.2+ enabled, weak ciphers disabled
- [ ] Database encryption enabled
- [ ] Backups configured and tested
- [ ] Monitoring and alerting configured
- [ ] DDoS protection enabled
- [ ] VPC and network isolation configured

**Application**:
- [ ] Authentication implemented and tested
- [ ] Authorization (RBAC) implemented and tested
- [ ] Input validation on all endpoints
- [ ] Output sanitization implemented
- [ ] Rate limiting configured
- [ ] Session management secure
- [ ] Audit logging comprehensive
- [ ] Error handling doesn't leak info
- [ ] Dependencies scanned for vulnerabilities

**Compliance**:
- [ ] HIPAA risk analysis completed
- [ ] BAA signed with all vendors
- [ ] Incident response plan documented
- [ ] Security policies documented
- [ ] Staff training completed
- [ ] Privacy notices provided
- [ ] Breach notification procedures ready

**Testing**:
- [ ] Penetration testing completed
- [ ] Vulnerability scanning completed
- [ ] Security code review completed
- [ ] Authentication bypass testing
- [ ] Authorization bypass testing
- [ ] SQL injection testing
- [ ] XSS testing
- [ ] CSRF testing

### Ongoing Compliance

**Monthly**:
- [ ] Review audit logs
- [ ] Check for failed login attempts
- [ ] Review user access
- [ ] Update dependencies
- [ ] Backup testing

**Quarterly**:
- [ ] Access control review
- [ ] Security awareness training
- [ ] Policy review and updates
- [ ] Vendor security assessment
- [ ] Vulnerability scanning

**Annually**:
- [ ] HIPAA risk analysis
- [ ] Penetration testing
- [ ] Disaster recovery drill
- [ ] Incident response drill
- [ ] Security audit
- [ ] BAA renewal with vendors

---

**Document Version**: 1.0
**Last Updated**: 2025-01-10
**Next Review**: 2025-04-10
**Owner**: Security Team
