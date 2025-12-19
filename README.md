# Food Export Compliance Service

A web-based system that helps food exporters ensure their products meet destination country regulations.

## Project Structure

```
food-export-compliance/
├── backend/          # Node.js/Express API server
├── frontend/         # React SPA
├── .kiro/           # Kiro specs and configuration
└── package.json     # Monorepo root configuration
```

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL >= 14

## Quick Start

For the fastest setup using Docker, see [QUICK_START.md](./QUICK_START.md).

### Docker Setup (Recommended)

```bash
# Windows
.\setup.ps1

# Linux/Mac
chmod +x setup.sh && ./setup.sh
```

Access the application at http://localhost:8080

### Manual Setup

#### 1. Install Dependencies

```bash
npm run install:all
```

#### 2. Configure Environment Variables

Copy the template files and update with your configuration:

```bash
# Backend
cp backend/.env.template backend/.env

# Frontend
cp frontend/.env.template frontend/.env
```

See [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md) for detailed configuration.

#### 3. Set Up Database

```bash
cd backend
npm run prisma:migrate
```

#### 4. Run Development Servers

In separate terminals:

```bash
# Backend (runs on port 3001)
npm run dev:backend

# Frontend (runs on port 5173)
npm run dev:frontend
```

## Available Scripts

### Root Level

- `npm run install:all` - Install all dependencies
- `npm run dev:frontend` - Start frontend dev server
- `npm run dev:backend` - Start backend dev server
- `npm run build:frontend` - Build frontend for production
- `npm run build:backend` - Build backend for production
- `npm run lint` - Lint all workspaces
- `npm run format` - Format code with Prettier

### Backend

- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm run start` - Run production build
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

### Frontend

- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Technology Stack

### Backend
- Node.js with Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT Authentication
- PDFKit for label generation

### Frontend
- React 18
- TypeScript
- React Router
- Tailwind CSS
- Axios
- React Hook Form

## Deployment

For detailed deployment instructions, including Docker setup, production configuration, and troubleshooting, see [DEPLOYMENT.md](./DEPLOYMENT.md).

### Quick Docker Deployment

```bash
# Copy environment file
copy .env.example .env

# Update .env with your configuration

# Start all services
docker-compose up -d

# Run database migrations
docker-compose exec backend npx prisma migrate deploy

# Optional: Seed database
docker-compose exec backend npm run prisma:seed
```

Access the application:
- Frontend: http://localhost:8080
- Backend API: http://localhost:3001
- Database: localhost:5432

## Development Guidelines

- Follow the ESLint and Prettier configurations
- Write TypeScript with strict mode enabled
- Use conventional commits for version control
- Test changes before committing

## License

Private - All rights reserved
