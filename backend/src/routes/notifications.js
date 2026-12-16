const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

// ============================================================
// ROTAS PÚBLICAS
// ============================================================
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: '✅ API de notificações está funcionando!',
    timestamp: new Date().toISOString(),
    endpoints: {
      protected: [
        '/list (GET)',
        '/recent (GET)',
        '/:id (GET)',
        '/:id/read (PUT)',
        '/read-all (PUT)',
        '/:id (DELETE)'
      ],
      admin: [
        '/admin/stats (GET)',
        '/admin/send-test (POST)'
      ]
    }
  });
});

// ============================================================
// MIDDLEWARE: Verificar se é admin (usando req.isAdmin do auth)
// ============================================================
const checkAdmin = (req, res, next) => {
  try {
    // O auth.js já define req.isAdmin baseado no token
    if (!req.isAdmin) {
      console.log('❌ [checkAdmin] Usuário não é admin:', req.user?.email);
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores.'
      });
    }
    console.log('✅ [checkAdmin] Admin verificado:', req.user?.email);
    next();
  } catch (error) {
    console.error('❌ [checkAdmin] Erro:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao verificar permissões'
    });
  }
};

// ============================================================
// ROTAS PROTEGIDAS
// ============================================================

// Listar notificações do usuário
router.get('/list', auth, notificationController.list);

// Buscar notificações recentes
router.get('/recent', auth, notificationController.getRecent);

// Buscar uma notificação
router.get('/:id', auth, notificationController.getById);

// Marcar como lida
router.put('/:id/read', auth, notificationController.markAsRead);

// Marcar todas como lidas
router.put('/read-all', auth, notificationController.markAllAsRead);

// Deletar notificação
router.delete('/:id', auth, notificationController.delete);

// ============================================================
// ROTAS ADMIN
// ============================================================

// Estatísticas das notificações
router.get('/admin/stats', auth, checkAdmin, notificationController.getStats);

// Enviar notificação de teste
router.post('/admin/send-test', auth, checkAdmin, notificationController.sendTest);

module.exports = router;