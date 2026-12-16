#!/bin/bash
echo "�� INICIANDO DEPLOY NO CLOUDPANEL"
echo "========================================"

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

check_error() {
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ ERRO: $1${NC}"
        exit 1
    fi
}

# 1. Backend
echo -e "${YELLOW}�� Instalando Backend...${NC}"
cd backend || exit
npm install --production
check_error "Falha no backend"

echo -e "${YELLOW}🚀 Iniciando Backend...${NC}"
pm2 delete backend 2>/dev/null
pm2 start server.js --name backend --env production
pm2 save
cd ..

# 2. Frontend
echo -e "${YELLOW}📦 Instalando Frontend...${NC}"
cd frontend || exit
npm install
check_error "Falha no frontend"

echo -e "${YELLOW}🔨 Buildando Frontend...${NC}"
npm run build
check_error "Falha no build"

echo -e "${YELLOW}🚀 Iniciando Frontend...${NC}"
pm2 delete frontend 2>/dev/null
pm2 start npm --name frontend -- start
pm2 save
cd ..

echo -e "${GREEN}✅ DEPLOY CONCLUÍDO!${NC}"
echo "🌐 Site: https://acompanhantevipp.com"
echo "📊 Status: pm2 status"
