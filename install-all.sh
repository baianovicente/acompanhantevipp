#!/bin/bash
echo "📦 INSTALANDO TUDO"
echo "=================="

# Backend
cd backend
npm install --production
cd ..

# Frontend
cd frontend
npm install
npm run build
cd ..

echo "✅ Tudo instalado!"
echo "🚀 Para iniciar: ./deploy.sh"
