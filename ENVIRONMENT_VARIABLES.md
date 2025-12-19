# Environment Variables Reference

This document provides a comprehensive reference for all environment variables used in the Food Export Compliance Service.

## Table of Contents

1. [Backend Environment Variables](#backend-environment-variables)
2. [Frontend Environment Variables](#frontend-environment-variables)
3. [Docker Compose Environment Variables](#docker-compose-environment-variables)
4. [Security Best Practices](#security-best-practices)
5. [Environment-Specific Configurations](#environment-specific-configurations)

## Backend Environment Variables

These variables are configured in `backend/.env` file.

### Database Configuration

#### `DATABASE_URL` (Required)
- **Description**: PostgreSQL database connection string
- **Format**: `postgresql://[user]:[password]@[host]:[port]/[database]?schema=public`
- **Example**: `postgresql://postgres:password@localhost:5432/food_compliance?schema=public`
- **Production**: Use managed database service URL (AWS RDS, Azure Database, etc.)

### Server Configuration

#### `PORT` (Required)
- **Description**: Port number for the backend server
- **Default**: `3001`
- **Example**: `3001`
- **Production**: Typically `3001` or `8080`

#### `NODE_ENV` (Required)
- **Description**: Application environment mode
- **Values**: `development`, `production`, `test`
- **Default**: `development`
- **Example**: `production`
- **Impact**: 
  - Affects error verbosity
  - Enables/disables certain middleware
  - Changes logging behavior

### JWT Authentication Configuration

#### `JWT_SECRET` (Required)
- **Description**: Secret key for signing JWT access tokens
- **Format**: String (minimum 32 characters recommended)
- **Example**: `your-secret-key-change-in-production-min-32-chars`
- **Security**: 
  - MUST be changed in production
  - Use cryptographically secure random string
  - Never commit to version control
  - Rotate regularly

#### `JWT_EXPIRES_IN` (Required)
- **Description**: Expiration time for JWT access tokens
- **Format**: Time string (e.g., `1h`, `30m`, `7d`)
- **Default**: `1h`
- **Example**: `1h`
- **Recommendation**: Keep short (1-2 hours) for security

#### `JWT_REFRESH_SECRET` (Required)
- **Description**: Secret key for signing JWT refresh tokens
- **Format**: String (minimum 32 characters recommended)
- **Example**: `your-refresh-secret-key-change-in-production-min-32-chars`
- **Security**: 
  - MUST be different from JWT_SECRET
  - MUST be changed in production
  - Use cryptographically secure random string

#### `JWT_REFRESH_EXPIRES_IN` (Required)
- **Description**: Expiration time for JWT refresh tokens
- **Format**: Time string (e.g., `7d`, `30d`)
- **Default**: `7d`
- **Example**: `7d`
- **Recommendation**: Longer than access token (7-30 days)

### Translation API Configuration

#### `TRANSLATION_API_KEY` (Required)
- **Description**: API key for translation service
- **Example**: `your-google-cloud-translation-api-key`
- **Providers**: 
  - Google Cloud Translation API
  - DeepL API
- **Security**: Never commit to version control

#### `TRANSLATION_API_PROVIDER` (Required)
- **Description**: Translation service provider
- **Values**: `google`, `deepl`
- **Default**: `google`
- **Example**: `google`

### Cache Configuration

#### `CACHE_TTL_SECONDS` (Optional)
- **Description**: Time-to-live for cached regulatory data in seconds
- **Default**: `86400` (24 hours)
- **Example**: `86400`
- **Recommendation**: 
  - Development: Lower value (3600 = 1 hour)
  - Production: Higher value (86400 = 24 hours)

### CORS Configuration

#### `CORS_ORIGIN` (Required)
- **Description**: Allowed origin for CORS requests
- **Format**: URL string
- **Example**: 
  - Development: `http://localhost:5173`
  - Production: `https://yourdomain.com`
- **Multiple Origins**: Comma-separated list (requires code modification)

## Frontend Environment Variables

These variables are configured in `frontend/.env` file. All frontend variables must be prefixed with `VITE_`.

### API Configuration

#### `VITE_API_BASE_URL` (Required)
- **Description**: Base URL for backend API
- **Format**: URL string ending with `/api`
- **Example**: 
  - Development: `http://localhost:3001/api`
  - Production: `https://api.yourdomain.com/api`
- **Note**: Must match backend URL

#### `VITE_ENV` (Optional)
- **Description**: Frontend environment identifier
- **Values**: `development`, `production`
- **Default**: `development`
- **Example**: `production`

## Docker Compose Environment Variables

These variables are configured in `.env` file at the root level for Docker Compose.

### Database Configuration

#### `DB_USER`
- **Description**: PostgreSQL username
- **Default**: `postgres`
- **Example**: `postgres`

#### `DB_PASSWORD`
- **Description**: PostgreSQL password
- **Default**: `postgres`
- **Example**: `secure_password_123`
- **Security**: Change in production

#### `DB_NAME`
- **Description**: PostgreSQL database name
- **Default**: `food_compliance`
- **Example**: `food_compliance`

#### `DB_PORT`
- **Description**: PostgreSQL port
- **Default**: `5432`
- **Example**: `5432`

### Service Port Configuration

#### `BACKEND_PORT`
- **Description**: Host port mapping for backend service
- **Default**: `3001`
- **Example**: `3001`

#### `FRONTEND_PORT`
- **Description**: Host port mapping for frontend service
- **Default**: `8080`
- **Example**: `8080`

### Optional Configuration

#### `SEED_DATABASE`
- **Description**: Whether to seed database on startup
- **Values**: `true`, `false`
- **Default**: `false`
- **Example**: `true`
- **Recommendation**: Only use in development

## Security Best Practices

### Secret Generation

Generate secure random secrets using:

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32

# Using PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

### Secret Management

1. **Never commit secrets to version control**
   - Add `.env` to `.gitignore`
   - Use `.env.example` or `.env.template` for documentation

2. **Use different secrets for each environment**
   - Development secrets can be shared in team
   - Production secrets must be unique and secure

3. **Use secret management services in production**
   - AWS Secrets Manager
   - Azure Key Vault
   - HashiCorp Vault
   - Google Cloud Secret Manager

4. **Rotate secrets regularly**
   - JWT secrets: Every 3-6 months
   - API keys: According to provider recommendations
   - Database passwords: Every 6-12 months

### Environment File Security

```bash
# Set restrictive permissions on .env files
# Linux/Mac
chmod 600 .env

# Verify .env is in .gitignore
git check-ignore .env
```

## Environment-Specific Configurations

### Development Environment

```env
# backend/.env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/food_compliance?schema=public"
PORT=3001
NODE_ENV=development
JWT_SECRET=dev-secret-not-for-production
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=dev-refresh-secret-not-for-production
JWT_REFRESH_EXPIRES_IN=7d
TRANSLATION_API_KEY=your-dev-api-key
TRANSLATION_API_PROVIDER=google
CACHE_TTL_SECONDS=3600
CORS_ORIGIN=http://localhost:5173
```

```env
# frontend/.env
VITE_API_BASE_URL=http://localhost:3001/api
VITE_ENV=development
```

### Production Environment

```env
# backend/.env
DATABASE_URL="postgresql://prod_user:SECURE_PASSWORD@prod-db.region.rds.amazonaws.com:5432/food_compliance?schema=public"
PORT=3001
NODE_ENV=production
JWT_SECRET=CHANGE_THIS_TO_SECURE_RANDOM_STRING_MIN_32_CHARS
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=CHANGE_THIS_TO_DIFFERENT_SECURE_RANDOM_STRING_MIN_32_CHARS
JWT_REFRESH_EXPIRES_IN=7d
TRANSLATION_API_KEY=your-production-api-key
TRANSLATION_API_PROVIDER=google
CACHE_TTL_SECONDS=86400
CORS_ORIGIN=https://yourdomain.com
```

```env
# frontend/.env
VITE_API_BASE_URL=https://api.yourdomain.com/api
VITE_ENV=production
```

### Testing Environment

```env
# backend/.env.test
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/food_compliance_test?schema=public"
PORT=3002
NODE_ENV=test
JWT_SECRET=test-secret
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=test-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d
TRANSLATION_API_KEY=test-api-key
TRANSLATION_API_PROVIDER=google
CACHE_TTL_SECONDS=60
CORS_ORIGIN=http://localhost:5173
```

## Validation

### Required Variables Checklist

Before deploying, ensure all required variables are set:

**Backend:**
- [ ] DATABASE_URL
- [ ] PORT
- [ ] NODE_ENV
- [ ] JWT_SECRET (changed from default)
- [ ] JWT_EXPIRES_IN
- [ ] JWT_REFRESH_SECRET (changed from default)
- [ ] JWT_REFRESH_EXPIRES_IN
- [ ] TRANSLATION_API_KEY
- [ ] TRANSLATION_API_PROVIDER
- [ ] CORS_ORIGIN

**Frontend:**
- [ ] VITE_API_BASE_URL

**Docker Compose (if using):**
- [ ] DB_USER
- [ ] DB_PASSWORD (changed from default)
- [ ] DB_NAME
- [ ] All backend variables listed above

### Environment Variable Validation Script

Create a script to validate environment variables:

```javascript
// validate-env.js
const requiredVars = [
  'DATABASE_URL',
  'PORT',
  'NODE_ENV',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'TRANSLATION_API_KEY',
  'CORS_ORIGIN'
];

const missing = requiredVars.filter(v => !process.env[v]);

if (missing.length > 0) {
  console.error('Missing required environment variables:');
  missing.forEach(v => console.error(`  - ${v}`));
  process.exit(1);
}

console.log('All required environment variables are set ✓');
```

## Troubleshooting

### Common Issues

1. **"JWT_SECRET is not defined"**
   - Ensure `.env` file exists in backend directory
   - Verify variable is set in `.env`
   - Restart backend server after changes

2. **"Cannot connect to database"**
   - Verify DATABASE_URL format
   - Check database is running
   - Verify credentials are correct
   - Check network connectivity

3. **"CORS error in browser"**
   - Verify CORS_ORIGIN matches frontend URL
   - Include protocol (http:// or https://)
   - Restart backend after changes

4. **"Translation API error"**
   - Verify TRANSLATION_API_KEY is valid
   - Check API quota/limits
   - Verify TRANSLATION_API_PROVIDER is correct

## Additional Resources

- [Prisma Connection URLs](https://www.prisma.io/docs/reference/database-reference/connection-urls)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [Google Cloud Translation API](https://cloud.google.com/translate/docs)
- [DeepL API Documentation](https://www.deepl.com/docs-api)

---

**Last Updated**: 2024
**Version**: 1.0.0
