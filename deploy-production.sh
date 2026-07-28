#!/bin/bash

# AeroLogix Nova - Production Deployment Script

set -e

echo "==============================================="
echo "  AeroLogix Nova - Production Deployment"
echo "==============================================="

echo "[1/6] Stopping existing containers..."
docker-compose down

echo "[2/6] Building Docker images..."
docker-compose build --no-cache

echo "[3/6] Starting production services..."
docker-compose up -d

echo "[4/6] Waiting for services to be ready..."
sleep 30

echo "[5/6] Running database initialization..."
docker-compose exec backend node src/init.js

echo "[6/6] Verifying deployment..."
if curl -f http://localhost/health > /dev/null 2>&1; then
    echo ""
    echo "==============================================="
    echo "  🚀 PRODUCTION DEPLOYMENT SUCCESSFUL!"
    echo "==============================================="
    echo "  Frontend: http://localhost"
    echo "  Backend API: http://localhost/api"
    echo "  Health Check: http://localhost/health"
    echo "  Login: admin / admin123"
    echo "==============================================="
else
    echo ""
    echo "❌ DEPLOYMENT FAILED - Check logs:"
    echo "  docker-compose logs"
fi

echo ""