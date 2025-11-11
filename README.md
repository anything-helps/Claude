# Pathfinders Client Management System

## Overview

**Pathfinders Client Management** is a production-ready, HIPAA-compliant, multi-tenant application designed for Washington State Foundational Community Supports (FCS) providers. The system unifies enrollment, eligibility verification, documentation, claims management, collaboration, automation, and analytics into a single comprehensive platform.

## Key Features

### Core Capabilities
- **Multi-tenant Architecture**: Strict tenant isolation with robust RBAC
- **Client Management**: Complete lifecycle from enrollment through service delivery
- **Service Reporting**: Multiple intake methods (in-app, voicemail, email)
- **Claims Management**: Automated submission, tracking, and reconciliation
- **AI-Powered Assistance**: Gemini integration for transcription, notes, and guidance
- **Eligibility Verification**: Real-time ProviderOne integration
- **Document Management**: Secure, classified document storage with versioning
- **Case Conferencing**: Integrated meeting management with transcripts and summaries
- **Analytics & Reporting**: Comprehensive dashboards and success metrics

### Compliance & Security
- HIPAA-compliant data handling and encryption
- Google Workspace OAuth authentication
- Role-based access control (RBAC) with 7 distinct roles
- Immutable audit logs for all sensitive operations
- TLS encryption in transit, KMS encryption at rest

## Technology Stack

### Frontend
- **Framework**: Flutter/Dart
- **Platforms**: Mobile (iOS/Android), Tablet, Desktop (Web/Native)
- **Responsive Design**: Mobile-first with tablet and desktop optimizations
- **Offline Support**: Encrypted local storage with automatic sync

### Backend
- **Platform**: Google Cloud Platform
- **Compute**: Cloud Run (serverless) or GKE (Kubernetes)
- **Database**: Cloud SQL (PostgreSQL) or Firestore
- **Storage**: Cloud Storage for documents and media
- **Queuing**: Cloud Tasks and Pub/Sub for async workflows
- **AI**: Gemini via Google AI Studio

### Integrations
- **Authentication**: Google OAuth with Workspace domain restriction
- **Eligibility**: ProviderOne API
- **Claims**: Wellpoint/FCS Program Processor APIs
- **EDI**: Stedi or similar for EDI transactions
- **Resources**: 211 and similar resource APIs
- **Telephony**: Voicemail service provider
- **Video**: Video conferencing platform APIs

## Project Structure

```
pathfinders-cms/
├── backend/
│   ├── api/                    # REST API endpoints
│   ├── models/                 # Data models and schemas
│   ├── services/               # Business logic services
│   ├── integrations/           # External API integrations
│   ├── auth/                   # Authentication and RBAC
│   ├── workers/                # Background job workers
│   ├── config/                 # Configuration management
│   └── tests/                  # Backend tests
├── frontend/
│   ├── lib/
│   │   ├── models/            # Data models
│   │   ├── services/          # API services
│   │   ├── screens/           # UI screens
│   │   ├── widgets/           # Reusable widgets
│   │   ├── providers/         # State management
│   │   └── utils/             # Utilities
│   ├── assets/                # Images, fonts, etc.
│   └── test/                  # Frontend tests
├── infrastructure/
│   ├── terraform/             # Infrastructure as Code
│   ├── kubernetes/            # K8s manifests (if using GKE)
│   └── docker/                # Container definitions
├── docs/
│   ├── ARCHITECTURE.md        # System architecture
│   ├── API.md                 # API documentation
│   ├── DATABASE.md            # Database schema
│   ├── SECURITY.md            # Security guidelines
│   ├── DEPLOYMENT.md          # Deployment guide
│   └── USER_GUIDE.md          # End-user documentation
└── scripts/
    ├── setup/                 # Setup and initialization scripts
    ├── migration/             # Database migration scripts
    └── utilities/             # Utility scripts
```

## System Roles

1. **CaseManager**: Primary client relationship manager
2. **ServiceProvider**: Delivers services and submits reports
3. **Administrator**: Tenant-level configuration and management
4. **Manager**: Supervises teams and approves workflows
5. **Leadership**: Access to aggregated metrics and analytics
6. **Auditor**: Read-only compliance and audit access
7. **AHSystemAdmin**: Platform-level administration across tenants

## Key Entities

### Core Entities
- **Tenant**: Organization/tenant configuration
- **User**: System users with roles and permissions
- **Team**: Groups of users for shared client access
- **Client**: Individuals receiving FCS services
- **Service**: Service reports and claims
- **ClientFCSAssessment**: Authorization and assessment tracking
- **Document**: Classified document storage
- **Discussion**: Case notes and threaded conversations

### Workflow Entities
- **ETRRequest**: Exception to Rule requests
- **ContactAttempt**: Client outreach tracking
- **ExpenseReimbursement**: Expense requests and approvals
- **CaseConference**: Meeting scheduling and summaries
- **WellpointReminder**: SLA-based follow-up tracking

### Support Entities
- **OrgConfig**: Per-tenant configuration
- **UserSettings**: User preferences and notifications
- **Resource**: Service and resource directory
- **APIRequestLog**: External API call auditing

## Getting Started

### Prerequisites
- Google Cloud Platform account with billing enabled
- Flutter SDK (latest stable)
- Docker and Docker Compose
- PostgreSQL 14+ (for local development)
- Node.js 18+ (for tooling)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/anything-helps/Claude.git
   cd Claude
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start backend services**
   ```bash
   cd backend
   docker-compose up -d
   npm install
   npm run migrate
   npm run dev
   ```

4. **Start Flutter frontend**
   ```bash
   cd frontend
   flutter pub get
   flutter run -d chrome  # or other device
   ```

5. **Run tests**
   ```bash
   # Backend
   cd backend && npm test

   # Frontend
   cd frontend && flutter test
   ```

### Deployment

See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed deployment instructions.

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [API Reference](docs/API.md)
- [Workflow Playbooks](docs/WORKFLOWS.md)
- [UI & UX Blueprint](docs/UI.md)
- [Security Guidelines](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [User Guide](docs/USER_GUIDE.md)

## Development Guidelines

### Code Standards
- **Backend**: Follow Node.js/TypeScript best practices, ESLint configuration
- **Frontend**: Follow Flutter/Dart style guide, use flutter analyze
- **Testing**: Minimum 80% code coverage for critical paths
- **Security**: All PHI/PII handling must be reviewed and audited

### Git Workflow
- Branch naming: `feature/`, `bugfix/`, `hotfix/`
- Commit messages: Conventional Commits format
- Pull requests: Required reviews before merge
- CI/CD: Automated testing and deployment

### Security Requirements
- Never commit secrets or credentials
- All API keys in environment variables or secret managers
- Regular security audits and dependency updates
- HIPAA compliance training for all contributors

## Success Metrics

### Administrative Efficiency
- 20-40% reduction in documentation burden
- 14-day claim turnaround target
- 80%+ on-time claim submission rate

### Service Reach
- Geographic coverage across WA State regions
- Caseload distribution and utilization
- Client engagement and retention rates

### Financial Performance
- Revenue capture and trends by program
- Denial and rejection rate reduction
- ETR approval rates

### Quality & Compliance
- Wellpoint SLA adherence
- Medicaid review completion rates
- Audit finding resolution time

## Support and Contribution

### Getting Help
- Internal Documentation: See `/docs` folder
- Technical Issues: Contact engineering team
- Security Issues: Report to security@anything-helps.org

### Contributing
This is a proprietary system for Anything Helps and authorized partners. Contribution guidelines are available to authorized team members.

## License

Copyright © 2025 Anything Helps. All rights reserved.

This software is proprietary and confidential. Unauthorized copying, distribution, or use is strictly prohibited.

## Compliance

This system is designed to comply with:
- HIPAA (Health Insurance Portability and Accountability Act)
- Washington State FCS program requirements
- Wellpoint/ProviderOne integration standards
- SOC 2 Type II controls (in progress)

## Version History

- **v1.0.0** (TBD): Initial production release

---

**Built with ❤️ for Washington State FCS providers**
