#!/bin/sh
# Database migration script for deployment
# This script runs Prisma migrations in production environments

set -e

echo "Starting database migration..."

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "Error: DATABASE_URL environment variable is not set"
    exit 1
fi

# Run migrations
echo "Running Prisma migrations..."
npx prisma migrate deploy

# Generate Prisma Client (if not already generated)
echo "Generating Prisma Client..."
npx prisma generate

# Optional: Seed database if SEED_DATABASE is set to true
if [ "$SEED_DATABASE" = "true" ]; then
    echo "Seeding database..."
    npm run prisma:seed
fi

echo "Database migration completed successfully!"
