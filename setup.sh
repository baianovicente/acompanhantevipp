#!/bin/bash
echo "🚀 INICIANDO DEPLOY..."
cd /home/acompanhantevipp/htdocs/acompanhantevipp.com
pm2 stop all 2>/dev/null
pm2 delete all 2>/dev/null
cd backend && npm install --production && cd ..
cd frontend && npm install && npm run build && cd ..
pm2 start backend/server.js --name backend
pm2 start "cd frontend && PORT=3000 npm start" --name frontend
pm2 save
pm2 status
echo "✅ DEPLOY FINALIZADO!"
