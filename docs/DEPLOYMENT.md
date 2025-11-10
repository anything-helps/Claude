# Pathfinders Client Management System - Deployment Guide

## Quick Start

### Local Development

```bash
# Clone repository
git clone https://github.com/anything-helps/Claude.git
cd Claude

# Start services with Docker Compose
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit .env files with your configuration

docker-compose up -d

# Run database migrations
docker-compose exec backend npx prisma migrate dev

# Access services
# Backend API: http://localhost:3000
# PgAdmin: http://localhost:5050
# Redis Commander: http://localhost:8081
```

### Production Deployment (Google Cloud)

```bash
# Set up GCP project
gcloud auth login
gcloud config set project pathfinders-prod

# Deploy infrastructure
cd infrastructure/terraform
terraform init
terraform plan
terraform apply

# Deploy backend
cd ../../backend
gcloud builds submit --config cloudbuild.yaml

# Deploy frontend (to Firebase Hosting or Cloud Storage + CDN)
cd ../frontend
flutter build web --release
firebase deploy
```

## Architecture

### Production Environment

```
[Users] → [Cloud Load Balancer] → [Cloud Run (API)]
                                      ↓
                            [Cloud SQL (PostgreSQL)]
                                      ↓
                            [Cloud Storage (Documents)]
                                      ↓
                    [Cloud KMS, Pub/Sub, Secret Manager]
```

### Components

- **Backend API**: Cloud Run (auto-scaling serverless containers)
- **Database**: Cloud SQL for PostgreSQL (HA configuration)
- **Cache**: Cloud Memorystore for Redis
- **Storage**: Cloud Storage (documents, backups)
- **Secrets**: Secret Manager
- **Keys**: Cloud KMS
- **Monitoring**: Cloud Logging, Cloud Monitoring, Error Reporting

## Prerequisites

### Required Accounts and Access
- Google Cloud Platform project with billing enabled
- Firebase project (for mobile/web hosting)
- Google Workspace for OAuth
- ProviderOne API credentials
- Wellpoint API credentials
- Gemini API key

### Required Tools
- gcloud CLI (latest)
- Terraform v1.5+
- Docker and Docker Compose
- Node.js 18+
- Flutter SDK 3.16+
- PostgreSQL 14+ (for local development)

## Infrastructure Setup (Terraform)

### 1. Initial Configuration

```bash
cd infrastructure/terraform

# Copy terraform.tfvars template
cp terraform.tfvars.example terraform.tfvars

# Edit terraform.tfvars with your values
vi terraform.tfvars
```

### 2. Create Infrastructure

```bash
# Initialize Terraform
terraform init

# Review planned changes
terraform plan

# Apply infrastructure
terraform apply

# Outputs will include:
# - Cloud SQL connection name
# - Cloud Run service URL
# - Cloud Storage bucket names
# - KMS keyring and keys
```

### 3. Configure Secrets

```bash
# Database password
echo -n "your-secure-password" | gcloud secrets create db-password --data-file=-

# JWT secret
openssl rand -base64 32 | gcloud secrets create jwt-secret --data-file=-

# API keys
echo -n "your-providerone-key" | gcloud secrets create providerone-api-key --data-file=-
echo -n "your-wellpoint-key" | gcloud secrets create wellpoint-api-key --data-file=-
echo -n "your-gemini-key" | gcloud secrets create gemini-api-key --data-file=-
```

## Backend Deployment

### Build and Deploy to Cloud Run

```bash
cd backend

# Build container
gcloud builds submit --tag gcr.io/PROJECT_ID/pathfinders-backend:latest

# Deploy to Cloud Run
gcloud run deploy pathfinders-backend \
  --image gcr.io/PROJECT_ID/pathfinders-backend:latest \
  --platform managed \
  --region us-west1 \
  --allow-unauthenticated \
  --min-instances 1 \
  --max-instances 100 \
  --memory 512Mi \
  --cpu 1 \
  --timeout 300 \
  --set-env-vars NODE_ENV=production \
  --set-secrets DATABASE_URL=db-connection-string:latest,JWT_SECRET=jwt-secret:latest

# Run database migrations
gcloud run jobs create pathfinders-migrate \
  --image gcr.io/PROJECT_ID/pathfinders-backend:latest \
  --region us-west1 \
  --set-secrets DATABASE_URL=db-connection-string:latest \
  --command npx \
  --args prisma,migrate,deploy

gcloud run jobs execute pathfinders-migrate
```

### CI/CD with Cloud Build

Create `cloudbuild.yaml`:
```yaml
steps:
  # Install dependencies
  - name: 'node:18'
    entrypoint: npm
    args: ['ci']

  # Run tests
  - name: 'node:18'
    entrypoint: npm
    args: ['test']

  # Build container
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/pathfinders-backend:$COMMIT_SHA', '.']

  # Push container
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/pathfinders-backend:$COMMIT_SHA']

  # Deploy to Cloud Run
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: gcloud
    args:
      - 'run'
      - 'deploy'
      - 'pathfinders-backend'
      - '--image=gcr.io/$PROJECT_ID/pathfinders-backend:$COMMIT_SHA'
      - '--region=us-west1'
      - '--platform=managed'

images:
  - 'gcr.io/$PROJECT_ID/pathfinders-backend:$COMMIT_SHA'
```

## Frontend Deployment

### Web (Firebase Hosting or Cloud Storage + CDN)

```bash
cd frontend

# Build for web
flutter build web --release --web-renderer html

# Deploy to Firebase
firebase deploy --only hosting

# OR deploy to Cloud Storage + Cloud CDN
gsutil -m rsync -r build/web gs://pathfinders-web-prod
```

### Mobile (App Stores)

#### Android

```bash
# Build APK
flutter build apk --release

# Build App Bundle (for Play Store)
flutter build appbundle --release

# Upload to Play Console
# (Manual or via Fastlane)
```

#### iOS

```bash
# Build for iOS
flutter build ios --release

# Archive and upload
# (Use Xcode or Fastlane)
```

## Database Management

### Migrations

```bash
# Create migration
npx prisma migrate dev --name add_new_field

# Apply migrations (production)
npx prisma migrate deploy

# Reset database (DANGEROUS - dev only)
npx prisma migrate reset
```

### Backups

Automated backups configured in Terraform:
- Daily full backups at 2 AM UTC
- 7-day retention
- Point-in-time recovery enabled

Manual backup:
```bash
gcloud sql backups create --instance=pathfinders-db-prod
```

### Restore

```bash
# List backups
gcloud sql backups list --instance=pathfinders-db-prod

# Restore from backup
gcloud sql backups restore BACKUP_ID \
  --backup-instance=pathfinders-db-prod \
  --instance=pathfinders-db-prod
```

## Monitoring and Logging

### Cloud Logging

```bash
# View logs
gcloud logging read "resource.type=cloud_run_revision" --limit 50

# Stream logs
gcloud logging tail "resource.type=cloud_run_revision"

# Filter logs
gcloud logging read "resource.type=cloud_run_revision AND severity>=ERROR"
```

### Cloud Monitoring

Dashboards configured for:
- API request rate, latency, errors
- Database connections, queries, replication lag
- Memory and CPU utilization
- Custom metrics (enrollments, claims, etc.)

### Alerting

Alerts configured for:
- Error rate > 5% for 5 minutes
- API latency p95 > 1s for 5 minutes
- Database CPU > 80% for 10 minutes
- Backup failures
- Security events

## Security Configuration

### SSL/TLS

Cloud Run and Load Balancer automatically handle SSL/TLS with Google-managed certificates.

For custom domains:
```bash
gcloud beta run domain-mappings create \
  --service pathfinders-backend \
  --domain api.pathfinders.anything-helps.org \
  --region us-west1
```

### Firewall Rules

```bash
# Restrict database access
gcloud sql instances patch pathfinders-db-prod \
  --authorized-networks=CLOUD_RUN_IP_RANGE
```

### IAM Roles

Principle of least privilege for service accounts:
```bash
# Backend service account
gcloud iam service-accounts create pathfinders-backend \
  --display-name="Pathfinders Backend Service Account"

# Grant permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:pathfinders-backend@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudsql.client"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:pathfinders-backend@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"
```

## Rollback Procedures

### Backend Rollback

```bash
# List revisions
gcloud run revisions list --service pathfinders-backend

# Rollback to previous revision
gcloud run services update-traffic pathfinders-backend \
  --to-revisions=PREVIOUS_REVISION=100
```

### Database Rollback

```bash
# Point-in-time recovery
gcloud sql instances clone SOURCE_INSTANCE TARGET_INSTANCE \
  --point-in-time='2025-01-10T12:00:00Z'
```

## Performance Optimization

### Auto-Scaling

Cloud Run auto-scales based on:
- CPU utilization
- Request concurrency
- Custom metrics

Configuration:
```bash
gcloud run services update pathfinders-backend \
  --min-instances=1 \
  --max-instances=100 \
  --concurrency=80 \
  --cpu=1 \
  --memory=512Mi
```

### Caching

Redis cache for:
- Session tokens
- User data
- Client lists
- Configuration

TTL: 5-60 minutes depending on data type

### CDN

Cloud CDN for static assets:
- Frontend web app
- Document downloads (with signed URLs)
- API responses (limited, cache-control headers)

## Cost Optimization

### Estimated Monthly Costs (Production)

- Cloud Run (API): $100-500 (based on traffic)
- Cloud SQL (HA): $300-600
- Cloud Storage: $20-100
- Cloud Memorystore (Redis): $50-150
- Cloud KMS: $10
- Networking: $50-200
- **Total**: ~$530-1,560/month

### Cost Reduction Strategies

1. **Right-size instances**: Monitor and adjust CPU/memory
2. **Auto-scaling**: Scale down during off-hours
3. **Storage lifecycle**: Archive old data to coldline storage
4. **Query optimization**: Reduce database load
5. **Caching**: Reduce API calls and database queries

## Troubleshooting

### Common Issues

**Issue: Database connection errors**
```bash
# Check Cloud SQL status
gcloud sql instances describe pathfinders-db-prod

# Test connection
gcloud sql connect pathfinders-db-prod --user=pathfinders
```

**Issue: High API latency**
```bash
# Check Cloud Run logs
gcloud logging read "resource.type=cloud_run_revision AND severity>=WARNING"

# Check database performance
# (Use Cloud Console → SQL → Query insights)
```

**Issue: Out of memory errors**
```bash
# Increase memory allocation
gcloud run services update pathfinders-backend --memory=1Gi
```

### Health Checks

```bash
# Backend health
curl https://api.pathfinders.anything-helps.org/health

# Detailed health
curl https://api.pathfinders.anything-helps.org/health/detailed

# Database health
gcloud sql instances describe pathfinders-db-prod | grep state
```

## Disaster Recovery

### Recovery Point Objective (RPO): < 1 hour
### Recovery Time Objective (RTO): < 4 hours

### DR Plan

1. **Database Failure**:
   - Automatic failover to standby replica (HA configuration)
   - RTO: < 5 minutes

2. **Region Failure**:
   - Manual failover to secondary region
   - Restore database from backup
   - Update DNS
   - RTO: < 4 hours

3. **Data Corruption**:
   - Identify corruption timestamp
   - Restore from point-in-time backup
   - Replay transaction logs
   - RTO: < 2 hours

### DR Testing

Conduct DR drills quarterly:
- Restore from backup
- Failover to secondary region
- Validate data integrity
- Document lessons learned

---

**Document Version**: 1.0
**Last Updated**: 2025-01-10
**Next Review**: 2025-04-10
