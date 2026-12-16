const express = require('express');
const router = express.Router();

console.log('📌 [ROUTES] Registrando rotas centralizadas...');

// ============================================================
// 🆕 ROTA DE HEALTH CHECK (PARA O FRONTEND)
// ============================================================
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    database: process.env.DB_HOST ? 'connected' : 'not configured'
  });
});
console.log('✅ [ROUTES] /health registrada');

// ============================================================
// ROTAS ADMIN
// ============================================================
router.use('/admin/banners', require('./adminBanners'));
console.log('✅ [ROUTES] /admin/banners registrada');

router.use('/admin', require('./admin'));
console.log('✅ [ROUTES] /admin registrada');

router.use('/admin/payments', require('./adminPayments'));
console.log('✅ [ROUTES] /admin/payments registrada');

router.use('/admin/stats', require('./adminStats'));
console.log('✅ [ROUTES] /admin/stats registrada');

router.use('/admin/users', require('./adminUsers'));
console.log('✅ [ROUTES] /admin/users registrada');

router.use('/admin/vip', require('./vipBanners'));
console.log('✅ [ROUTES] /admin/vip registrada');

// ============================================================
// ROTAS DE AUTENTICAÇÃO
// ============================================================
router.use('/auth', require('./auth'));
console.log('✅ [ROUTES] /auth registrada');

// ============================================================
// ROTAS PÚBLICAS
// ============================================================
router.use('/profiles', require('./profiles'));
console.log('✅ [ROUTES] /profiles registrada');

router.use('/media', require('./media'));
console.log('✅ [ROUTES] /media registrada');

router.use('/banners', require('./publicBanners'));
console.log('✅ [ROUTES] /banners registrada');

router.use('/payments', require('./payments'));
console.log('✅ [ROUTES] /payments registrada');

router.use('/plans', require('./plans'));
console.log('✅ [ROUTES] /plans registrada');

router.use('/subscriptions', require('./subscriptions'));
console.log('✅ [ROUTES] /subscriptions registrada');

router.use('/favorites', require('./favorites'));
console.log('✅ [ROUTES] /favorites registrada');

router.use('/stories', require('./stories'));
console.log('✅ [ROUTES] /stories registrada');

// ============================================================
// SISTEMA DE CARTEIRA E INDICAÇÃO
// ============================================================
router.use('/wallet', require('./wallet'));
console.log('✅ [ROUTES] /wallet registrada');

router.use('/referrals', require('./referrals'));
console.log('✅ [ROUTES] /referrals registrada');

// ============================================================
// ROTAS DE NOTIFICAÇÕES
// ============================================================
router.use('/notifications', require('./notifications'));
console.log('✅ [ROUTES] /notifications registrada');

// ============================================================
// ROTAS DE ESTATÍSTICAS
// ============================================================
router.use('/stats', require('./stats'));
console.log('✅ [ROUTES] /stats registrada');

// ============================================================
// ROTA DE VERIFICAÇÃO
// ============================================================
router.use('/verify', require('./verifyRoutes'));
console.log('✅ [ROUTES] /verify registrada');

// ============================================================
// SISTEMA DE CHAT
// ============================================================
router.use('/chat', require('./chat'));
console.log('✅ [ROUTES] /chat registrada');

// ============================================================
// SISTEMA DE SUPORTE (USUÁRIO)
// ============================================================
router.use('/support', require('./support'));
console.log('✅ [ROUTES] /support registrada');

// ============================================================
// ROTA DE USUÁRIOS
// ============================================================
router.use('/users', require('./users'));
console.log('✅ [ROUTES] /users registrada');

// ============================================================
// INTERAÇÕES (Contratar, Avaliar, Comentar, Favoritar)
// ============================================================
router.use('/interactions', require('./interactions'));
console.log('✅ [ROUTES] /interactions registrada');

// ============================================================
// ROTA DE UPLOADS
// ============================================================
router.use('/uploads', express.static('uploads'));
console.log('✅ [ROUTES] /uploads registrada');

// ============================================================
// ROTA DE TESTE DA API
// ============================================================
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: '✅ API funcionando!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    port: process.env.PORT || 5001,
    database: process.env.DB_HOST ? 'Conectado' : 'Não configurado',
    routes: {
      auth: '/api/auth',
      profiles: '/api/profiles',
      notifications: '/api/notifications',
      payments: '/api/payments',
      admin: '/api/admin',
      wallet: '/api/wallet',
      referrals: '/api/referrals',
      stories: '/api/stories',
      favorites: '/api/favorites',
      banners: '/api/banners',
      plans: '/api/plans',
      subscriptions: '/api/subscriptions',
      media: '/api/media',
      stats: '/api/stats',
      verify: '/api/verify',
      chat: '/api/chat',
      support: '/api/support',
      users: '/api/users',
      interactions: '/api/interactions',
      uploads: '/api/uploads'
    }
  });
});

// ============================================================
// ROTA 404 PARA ROTAS NÃO ENCONTRADAS
// ============================================================
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Rota não encontrada',
    path: req.originalUrl,
    method: req.method
  });
});

console.log('✅ [ROUTES] Todas as rotas registradas com sucesso!');

module.exports = router;