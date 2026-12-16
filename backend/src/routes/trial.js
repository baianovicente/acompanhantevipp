const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { checkTrialStatus } = require('../services/trialService');

console.log('✅ [TRIAL ROUTE] CARREGADO - USANDO BANCO DE DADOS!');

// GET /api/trial/status - Verificar status do trial
router.get('/status', auth, async (req, res) => {
  console.log('📊 [TRIAL ROUTE] Rota /status chamada!');
  
  try {
    const userId = req.userId;
    console.log(`📊 [TRIAL ROUTE] Verificando status para usuário ${userId}`);
    
    // 🔴 CHAMAR O BANCO DE DADOS
    const status = await checkTrialStatus(userId);
    console.log(`📊 [TRIAL ROUTE] Status retornado:`, status);
    
    res.json({
      success: true,
      ...status
    });
    
  } catch (error) {
    console.error('❌ [TRIAL ROUTE] Erro:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;