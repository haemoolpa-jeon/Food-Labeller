# Setup script for Food Export Compliance Service (PowerShell)
# This script helps set up the development environment on Windows

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Food Export Compliance Service - Setup" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is installed
try {
    docker --version | Out-Null
    Write-Host "✓ Docker is installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not installed. Please install Docker Desktop first." -ForegroundColor Red
    Write-Host "   Visit: https://docs.docker.com/desktop/install/windows-install/" -ForegroundColor Yellow
    exit 1
}

# Check if Docker Compose is installed
try {
    docker-compose --version | Out-Null
    Write-Host "✓ Docker Compose is installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker Compose is not installed. Please install Docker Compose first." -ForegroundColor Red
    exit 1
}

Write-Host ""

# Create .env file if it doesn't exist
if (-not (Test-Path .env)) {
    Write-Host "Creating .env file from .env.example..." -ForegroundColor Yellow
    Copy-Item .env.example .env
    Write-Host "✓ .env file created" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  IMPORTANT: Please edit .env and update the following:" -ForegroundColor Yellow
    Write-Host "   - TRANSLATION_API_KEY: Your translation API key" -ForegroundColor Yellow
    Write-Host "   - JWT_SECRET: Change to a secure random string" -ForegroundColor Yellow
    Write-Host "   - JWT_REFRESH_SECRET: Change to a different secure random string" -ForegroundColor Yellow
    Write-Host "   - DB_PASSWORD: Change to a secure password" -ForegroundColor Yellow
    Write-Host ""
    
    # Generate sample secrets
    Write-Host "Here are some generated secure secrets you can use:" -ForegroundColor Cyan
    $secret1 = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
    $secret2 = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
    Write-Host "JWT_SECRET=$secret1" -ForegroundColor White
    Write-Host "JWT_REFRESH_SECRET=$secret2" -ForegroundColor White
    Write-Host ""
    
    Read-Host "Press Enter to continue after updating .env file"
} else {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "Building Docker containers..." -ForegroundColor Yellow
docker-compose build

Write-Host ""
Write-Host "Starting services..." -ForegroundColor Yellow
docker-compose up -d

Write-Host ""
Write-Host "Waiting for database to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "Running database migrations..." -ForegroundColor Yellow
docker-compose exec -T backend npx prisma migrate deploy

Write-Host ""
$seed = Read-Host "Do you want to seed the database with sample data? (y/n)"
if ($seed -eq "y" -or $seed -eq "Y") {
    Write-Host "Seeding database..." -ForegroundColor Yellow
    docker-compose exec -T backend npm run prisma:seed
    Write-Host "✓ Database seeded" -ForegroundColor Green
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Setup Complete! 🎉" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your application is now running:" -ForegroundColor White
Write-Host "  Frontend: http://localhost:8080" -ForegroundColor Cyan
Write-Host "  Backend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "  Database: localhost:5432" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful commands:" -ForegroundColor White
Write-Host "  View logs:        docker-compose logs -f" -ForegroundColor Yellow
Write-Host "  Stop services:    docker-compose down" -ForegroundColor Yellow
Write-Host "  Restart services: docker-compose restart" -ForegroundColor Yellow
Write-Host ""
Write-Host "For more information, see DEPLOYMENT.md" -ForegroundColor White
Write-Host ""
