# Quick Start Guide

Get the Food Export Compliance Service up and running in minutes.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose installed
- Translation API key (Google Cloud Translation or DeepL)

## Setup (First Time)

### Option 1: Automated Setup (Recommended)

**Windows (PowerShell):**
```powershell
.\setup.ps1
```

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

### Option 2: Manual Setup

1. **Create environment file**
   ```bash
   copy .env.example .env
   ```

2. **Edit .env file** and update:
   - `TRANSLATION_API_KEY` - Your API key
   - `JWT_SECRET` - Secure random string (min 32 chars)
   - `JWT_REFRESH_SECRET` - Different secure random string
   - `DB_PASSWORD` - Secure database password

3. **Start services**
   ```bash
   docker-compose up -d
   ```

4. **Run migrations**
   ```bash
   docker-compose exec backend npx prisma migrate deploy
   ```

5. **Seed database (optional)**
   ```bash
   docker-compose exec backend npm run prisma:seed
   ```

## Access Application

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3001
- **Database**: localhost:5432

## Common Commands

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Stop Services
```bash
docker-compose down
```

### Restart Services
```bash
docker-compose restart
```

### Rebuild Containers
```bash
docker-compose up -d --build
```

### Database Operations
```bash
# Run migrations
docker-compose exec backend npx prisma migrate deploy

# Seed database
docker-compose exec backend npm run prisma:seed

# Open Prisma Studio
docker-compose exec backend npx prisma studio

# Reset database (WARNING: deletes all data)
docker-compose exec backend npx prisma migrate reset
```

### Check Service Health
```bash
# Backend health
curl http://localhost:3001/health

# Frontend health
curl http://localhost:8080/health
```

## Troubleshooting

### Services won't start
```bash
# Check logs
docker-compose logs

# Check if ports are in use
netstat -ano | findstr :3001
netstat -ano | findstr :8080
netstat -ano | findstr :5432
```

### Database connection errors
```bash
# Verify database is running
docker-compose ps db

# Check database logs
docker-compose logs db

# Restart database
docker-compose restart db
```

### Frontend can't connect to backend
1. Verify backend is running: `docker-compose ps backend`
2. Check backend logs: `docker-compose logs backend`
3. Verify CORS_ORIGIN in .env matches frontend URL
4. Check VITE_API_BASE_URL in frontend/.env

### Translation API errors
1. Verify TRANSLATION_API_KEY is correct
2. Check API quota/limits
3. Verify TRANSLATION_API_PROVIDER is set correctly

## Development Workflow

### Making Code Changes

**Backend changes:**
```bash
# Rebuild backend
docker-compose up -d --build backend

# View logs
docker-compose logs -f backend
```

**Frontend changes:**
```bash
# Rebuild frontend
docker-compose up -d --build frontend

# View logs
docker-compose logs -f frontend
```

### Database Schema Changes

1. Update `backend/prisma/schema.prisma`
2. Create migration:
   ```bash
   cd backend
   npx prisma migrate dev --name your_migration_name
   ```
3. Rebuild backend:
   ```bash
   docker-compose up -d --build backend
   ```

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for comprehensive production deployment instructions.

Quick production start:
```bash
# Use production environment file
copy .env.production.example .env.production

# Edit .env.production with production values

# Start with production config
docker-compose -f docker-compose.prod.yml --env-file .env.production up -d
```

## Additional Resources

- [Full Deployment Guide](./DEPLOYMENT.md)
- [Environment Variables Reference](./ENVIRONMENT_VARIABLES.md)
- [Project README](./README.md)

## Support

If you encounter issues:
1. Check logs: `docker-compose logs`
2. Verify environment variables are set correctly
3. Ensure all required services are running: `docker-compose ps`
4. Review [DEPLOYMENT.md](./DEPLOYMENT.md) troubleshooting section

---

**Need Help?** Check the full documentation in DEPLOYMENT.md
