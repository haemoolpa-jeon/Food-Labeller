#!/bin/bash
# Setup script for Food Export Compliance Service
# This script helps set up the development environment

set -e

echo "=========================================="
echo "Food Export Compliance Service - Setup"
echo "=========================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "   Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "✓ Docker and Docker Compose are installed"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file from .env.example..."
    cp .env.example .env
    echo "✓ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Please edit .env and update the following:"
    echo "   - TRANSLATION_API_KEY: Your translation API key"
    echo "   - JWT_SECRET: Change to a secure random string"
    echo "   - JWT_REFRESH_SECRET: Change to a different secure random string"
    echo "   - DB_PASSWORD: Change to a secure password"
    echo ""
    read -p "Press Enter to continue after updating .env file..."
else
    echo "✓ .env file already exists"
fi

echo ""
echo "Building Docker containers..."
docker-compose build

echo ""
echo "Starting services..."
docker-compose up -d

echo ""
echo "Waiting for database to be ready..."
sleep 10

echo ""
echo "Running database migrations..."
docker-compose exec -T backend npx prisma migrate deploy

echo ""
read -p "Do you want to seed the database with sample data? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Seeding database..."
    docker-compose exec -T backend npm run prisma:seed
    echo "✓ Database seeded"
fi

echo ""
echo "=========================================="
echo "Setup Complete! 🎉"
echo "=========================================="
echo ""
echo "Your application is now running:"
echo "  Frontend: http://localhost:8080"
echo "  Backend:  http://localhost:3001"
echo "  Database: localhost:5432"
echo ""
echo "Useful commands:"
echo "  View logs:        docker-compose logs -f"
echo "  Stop services:    docker-compose down"
echo "  Restart services: docker-compose restart"
echo ""
echo "For more information, see DEPLOYMENT.md"
echo ""
