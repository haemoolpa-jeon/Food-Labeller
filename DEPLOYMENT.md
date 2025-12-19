# Food Export Compliance Service - Deployment Guide

This guide provides comprehensive instructions for deploying the Food Export Compliance Service in various environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Variables](#environment-variables)
3. [Local Development Deployment](#local-development-deployment)
4. [Production Deployment](#production-deployment)
5. [Database Migrations](#database-migrations)
6. [Health Checks](#health-checks)
7. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software

- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Node.js**: Version 18 or higher (for local development)
- **PostgreSQL**: Version 14 or higher (if not using Docker)

### Required Services

- **PostgreSQL Database**: Managed service (AWS RDS, Azure Database, etc.) or self-hosted
- **Translation API**: Google Cloud Translation API or DeepL API account

## Environment Variables

### Core Environment Variables

All environment variables are documented in `.env.example` and `.env.production.example` files.

#### Database Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` | Yes |
| `DB_USER` | Database username | `postgres` | Yes (Docker) |
| `DB_PASSWORD` | Database password | `secure_password` | Yes (Docker) |
| `DB_NAME` | Database name | `food_compliance` | Yes (Docker) |
| `DB_PORT` | Database port | `5432` | Yes (Docker) |

#### Backend Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `PORT` | Backend server port | `3001` | Yes |
| `NODE_ENV` | Environment mode | `production` | Yes |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | `your-secret-key` | Yes |
| `JWT_EXPIRES_IN` | JWT token expiration | `1h` | Yes |
| `JWT_REFRESH_SECRET` | Refresh token secret (min 32 chars) | `your-refresh-secret` | Yes |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiration | `7d` | Yes |
| `TRANSLATION_API_KEY` | Translation service API key | `your-api-key` | Yes |
| `TRANSLATION_API_PROVIDER` | Translation provider | `google` or `deepl` | Yes |
| `CACHE_TTL_SECONDS` | Cache time-to-live | `86400` | No |
| `CORS_ORIGIN` | Allowed CORS origin | `https://example.com` | Yes |

#### Frontend Configuration

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `VITE_API_BASE_URL` | Backend API URL | `http://localhost:3001/api` | Yes |
| `VITE_ENV` | Frontend environment | `production` | No |

### Security Considerations

⚠️ **IMPORTANT**: Never commit `.env` files to version control!

- Use strong, randomly generated secrets for JWT tokens (minimum 32 characters)
- Rotate secrets regularly in production
- Use different secrets for development and production
- Store production secrets in a secure vault (AWS Secrets Manager, Azure Key Vault, etc.)

## Local Development Deployment

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd food-export-compliance
   ```

2. **Create environment file**
   ```bash
   copy .env.example .env
   ```
   
   Edit `.env` and update the values, especially:
   - `TRANSLATION_API_KEY`: Your translation API key
   - `JWT_SECRET` and `JWT_REFRESH_SECRET`: Change to secure random strings

3. **Start all services**
   ```bash
   docker-compose up -d
   ```

4. **Run database migrations**
   ```bash
   docker-compose exec backend npx prisma migrate deploy
   ```

5. **Seed the database (optional)**
   ```bash
   docker-compose exec backend npm run prisma:seed
   ```

6. **Access the application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3001
   - Database: localhost:5432

### Development Commands

```bash
# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart services
docker-compose restart

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes database data)
docker-compose down -v

# Rebuild containers
docker-compose up -d --build
```

## Production Deployment

### Pre-Deployment Checklist

- [ ] Set up managed PostgreSQL database (AWS RDS, Azure Database, etc.)
- [ ] Obtain SSL certificates for HTTPS
- [ ] Configure DNS records
- [ ] Set up translation API account with production limits
- [ ] Generate secure JWT secrets (min 32 characters)
- [ ] Configure backup strategy for database
- [ ] Set up monitoring and logging
- [ ] Configure firewall rules

### Deployment Steps

1. **Prepare production environment file**
   ```bash
   copy .env.production.example .env.production
   ```
   
   Update all values in `.env.production`, especially:
   - Database connection string (use managed database)
   - JWT secrets (generate new secure random strings)
   - CORS origin (your production domain)
   - Translation API key (production key)

2. **Build and start production containers**
   ```bash
   docker-compose -f docker-compose.prod.yml --env-file .env.production up -d --build
   ```

3. **Run database migrations**
   ```bash
   docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy
   ```

4. **Verify deployment**
   ```bash
   # Check container status
   docker-compose -f docker-compose.prod.yml ps
   
   # Check health endpoints
   curl http://localhost:3001/health
   curl http://localhost:8080/health
   ```

### Using Managed Database Services

For production, it's recommended to use managed database services instead of containerized PostgreSQL.

#### AWS RDS Example

1. Create PostgreSQL RDS instance
2. Configure security groups to allow backend container access
3. Update `DATABASE_URL` in `.env.production`:
   ```
   DATABASE_URL="postgresql://username:password@your-rds-endpoint.region.rds.amazonaws.com:5432/food_compliance?schema=public"
   ```
4. Remove the `db` service from `docker-compose.prod.yml`

#### Azure Database for PostgreSQL Example

1. Create Azure Database for PostgreSQL
2. Configure firewall rules
3. Update `DATABASE_URL` in `.env.production`:
   ```
   DATABASE_URL="postgresql://username@servername:password@servername.postgres.database.azure.com:5432/food_compliance?schema=public&sslmode=require"
   ```

### Reverse Proxy Configuration (Nginx/Apache)

For production, place a reverse proxy in front of the containers:

#### Nginx Example

```nginx
# Backend API
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Frontend
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Database Migrations

### Running Migrations

Migrations are automatically run when the backend container starts in the docker-compose configuration. To run manually:

```bash
# Development
docker-compose exec backend npx prisma migrate deploy

# Production
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy
```

### Creating New Migrations

During development, create new migrations:

```bash
# Navigate to backend directory
cd backend

# Create migration
npx prisma migrate dev --name your_migration_name

# Generate Prisma Client
npx prisma generate
```

### Migration Script

A dedicated migration script is available at `backend/prisma/migrate-deploy.sh`:

```bash
# Make script executable
chmod +x backend/prisma/migrate-deploy.sh

# Run migration script
docker-compose exec backend sh /app/prisma/migrate-deploy.sh
```

### Rollback Strategy

Prisma doesn't support automatic rollbacks. To rollback:

1. Restore database from backup
2. Deploy previous application version
3. Run migrations up to the desired state

## Health Checks

Both frontend and backend include health check endpoints:

### Backend Health Check

```bash
curl http://localhost:3001/health
# Expected response: {"status":"ok"}
```

### Frontend Health Check

```bash
curl http://localhost:8080/health
# Expected response: healthy
```

### Docker Health Checks

Health checks are configured in Dockerfiles and docker-compose files:

- Backend: Checks every 30s, 3 retries, 40s start period
- Frontend: Checks every 30s, 3 retries, 10s start period

View health status:
```bash
docker-compose ps
```

## Troubleshooting

### Container Won't Start

1. **Check logs**
   ```bash
   docker-compose logs backend
   docker-compose logs frontend
   ```

2. **Verify environment variables**
   ```bash
   docker-compose config
   ```

3. **Check port conflicts**
   ```bash
   # Windows
   netstat -ano | findstr :3001
   netstat -ano | findstr :8080
   ```

### Database Connection Issues

1. **Verify DATABASE_URL format**
   ```
   postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public
   ```

2. **Check database is accessible**
   ```bash
   docker-compose exec backend npx prisma db pull
   ```

3. **Verify database service is running**
   ```bash
   docker-compose ps db
   ```

### Migration Failures

1. **Check migration status**
   ```bash
   docker-compose exec backend npx prisma migrate status
   ```

2. **Reset database (development only)**
   ```bash
   docker-compose exec backend npx prisma migrate reset
   ```

3. **Manual migration**
   ```bash
   docker-compose exec backend npx prisma migrate deploy --schema=/app/prisma/schema.prisma
   ```

### Frontend Build Failures

1. **Check build logs**
   ```bash
   docker-compose logs frontend
   ```

2. **Verify VITE_API_BASE_URL is set correctly**

3. **Rebuild with no cache**
   ```bash
   docker-compose build --no-cache frontend
   ```

### Translation API Issues

1. **Verify API key is correct**
2. **Check API quota/limits**
3. **Verify provider is set correctly** (`google` or `deepl`)
4. **Check backend logs for API errors**

### Performance Issues

1. **Check container resource usage**
   ```bash
   docker stats
   ```

2. **Increase container resources** in Docker Desktop settings

3. **Check database query performance**
   ```bash
   docker-compose exec backend npx prisma studio
   ```

4. **Review cache configuration** (CACHE_TTL_SECONDS)

## Monitoring and Logging

### Log Management

Logs are configured with rotation in production:
- Maximum size: 10MB per file
- Maximum files: 3
- Format: JSON

View logs:
```bash
# All services
docker-compose logs -f

# Specific service with timestamps
docker-compose logs -f --timestamps backend

# Last 100 lines
docker-compose logs --tail=100 backend
```

### Recommended Monitoring Tools

- **Application Monitoring**: New Relic, Datadog, or Application Insights
- **Container Monitoring**: Prometheus + Grafana
- **Log Aggregation**: ELK Stack (Elasticsearch, Logstash, Kibana) or Splunk
- **Uptime Monitoring**: UptimeRobot, Pingdom, or StatusCake

## Backup and Recovery

### Database Backup

```bash
# Create backup
docker-compose exec db pg_dump -U postgres food_compliance > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore backup
docker-compose exec -T db psql -U postgres food_compliance < backup_20231201_120000.sql
```

### Automated Backups

Set up automated backups using:
- AWS RDS automated backups
- Azure Database automated backups
- Cron jobs with pg_dump
- Third-party backup solutions

## Scaling Considerations

### Horizontal Scaling

1. **Backend**: Run multiple backend containers behind a load balancer
2. **Frontend**: Use CDN for static assets
3. **Database**: Use read replicas for read-heavy workloads

### Vertical Scaling

Increase container resources in docker-compose:

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
```

## Support

For issues or questions:
1. Check this deployment guide
2. Review application logs
3. Check GitHub issues
4. Contact development team

---

**Last Updated**: 2024
**Version**: 1.0.0
