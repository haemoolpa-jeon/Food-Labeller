# Database Setup Guide

## Prerequisites

- PostgreSQL 12 or higher installed and running
- Database connection configured in `.env` file

## Initial Setup

1. **Start PostgreSQL** (if not already running)

2. **Create the database** (if it doesn't exist):
   ```bash
   createdb food_compliance
   ```

3. **Run migrations** to create tables:
   ```bash
   npm run prisma:migrate
   ```

4. **Seed the database** with sample regulatory data:
   ```bash
   npm run prisma:seed
   ```

## Database Schema

The schema includes four main models:

- **User**: User accounts with authentication
- **Product**: Food products with ingredients and nutritional information
- **ComplianceCheck**: Results of compliance checks for products against country regulations
- **CountryRegulation**: Regulatory requirements for different countries

## Seeded Data

The seed script populates regulatory data for three countries:

- **United States (US)**: FDA regulations, allergen requirements, banned ingredients
- **Germany/EU (DE)**: EU food safety regulations, E-number additives, organic standards
- **Japan (JP)**: JAS standards, Japanese allergen requirements, food sanitation law

## Useful Commands

- **Generate Prisma Client**: `npm run prisma:generate`
- **Create migration**: `npm run prisma:migrate`
- **Open Prisma Studio**: `npm run prisma:studio`
- **Seed database**: `npm run prisma:seed`

## Notes

- The migration files are version-controlled and should be committed
- When the database is available, run `npm run prisma:migrate` to apply the schema
- The seed script can be run multiple times (it clears existing country regulations first)
