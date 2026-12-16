const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');
const referralController = require('../controllers/referralController');

// ============================================================
// ROTAS PÚBLICAS
// ============================================================

// Verificar código de indicação
router.get('/verify/:code', referralController.verifyCode);

// Registrar indicação via código
router.post('/register/:referralCode', auth, referralController.registerReferral);

// Rota de teste
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: '✅ API de indicações está funcionando!',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: ['/verify/:code (GET)'],
      protected: [
        '/link (GET)',
        '/stats (GET)',
        '/list (GET)',
        '/ranking (GET)',
        '/share (GET)'
      ],
      admin: [
        '/admin/process (POST)',
        '/admin/stats (GET)',
        '/admin/update/:id (PUT)'
      ]
    }
  });
});

// ============================================================
// ROTAS PROTEGIDAS
// ============================================================

// Gerar link de indicação
router.get('/link', auth, referralController.generateLink);

// Estatísticas do usuário
router.get('/stats', auth, referralController.getUserStats);

// Listar indicações
router.get('/list', auth, referralController.listReferrals);

// Ranking de indicações
router.get('/ranking', auth, referralController.getRanking);

// Informações para compartilhamento
router.get('/share', auth, referralController.getShareInfo);

// ============================================================
// ROTAS ADMIN
// ============================================================

// Middleware para verificar admin
const isAdmin = async (req, res, next) => {
  try {
    const userId = req.userId || req.user?.id;
    const userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    
    if (!user || user.user_type !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores.'
      });
    }
    next();
  } catch (error) {
    console.error('❌ Erro ao verificar admin:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao verificar permissões'
    });
  }
};

// Processar indicações pendentes
router.post('/admin/process', auth, isAdmin, referralController.processPending);

// Estatísticas do sistema
router.get('/admin/stats', auth, isAdmin, referralController.getSystemStats);

// Atualizar status da indicação
router.put('/admin/update/:id', auth, isAdmin, referralController.updateStatus);

// Listar todas as indicações (admin)
router.get('/admin/all', auth, isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, status = null } = req.query;
    const Referral = require('../models/Referral');
    
    const result = await Referral.findWithFilters({
      page: parseInt(page),
      limit: parseInt(limit),
      status: status
    });
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('❌ Erro ao listar todas as indicações:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao listar indicações'
    });
  }
});

// ============================================================
// ROTAS LEGADAS (MANTER COMPATIBILIDADE)
// ============================================================

// Obter estatísticas (rota antiga)
router.get('/stats-old', auth, async (req, res) => {
  try {
    const userId = req.userId;

    const referrals = await query(
      `SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN bonus_paid = 1 THEN 1 END) as bonus_paid
      FROM referrals 
      WHERE referrer_id = ?`,
      [userId]
    );

    const referralCode = Buffer.from(userId).toString('base64').substring(0, 8);
    const websiteUrl = process.env.WEBSITE_URL || 'http://localhost:3000';
    const link = `${websiteUrl}/ref/${referralCode}`;

    res.json({
      success: true,
      data: {
        total: parseInt(referrals[0]?.total || 0),
        active: parseInt(referrals[0]?.active || 0),
        completed: parseInt(referrals[0]?.completed || 0),
        bonus_paid: parseInt(referrals[0]?.bonus_paid || 0),
        target: 10,
        bonus: 100,
        link,
        referral_code: referralCode
      }
    });
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
});

module.exports = router;
