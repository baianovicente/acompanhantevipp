const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const paymentController = require('../controllers/paymentController');

// ============================================================
// ROTAS PÚBLICAS
// ============================================================

// Webhook IPN (NOWPayments) - Rota principal
router.post('/ipn', paymentController.handleIPN);

// Webhook IPN NOWPayments (compatibilidade)
router.post('/nowpayments/ipn', paymentController.handleIPN);

// Webhook IPN - GET para verificação (NOWPayments pode fazer GET)
router.get('/ipn', paymentController.handleIPN);

// Webhook IPN - GET para verificação (compatibilidade)
router.get('/nowpayments/ipn', paymentController.handleIPN);

// ROTA DE TESTE
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: '✅ API de pagamentos está funcionando!',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        '/ipn (POST)', 
        '/nowpayments/ipn (POST)', 
        '/test (GET)'
      ],
      protected: [
        '/create (POST)', 
        '/status/:id (GET)', 
        '/list (GET)'
      ],
      admin: [
        '/admin/all (GET)', 
        '/admin/stats (GET)', 
        '/admin/update/:id (PUT)'
      ]
    }
  });
});

// ============================================================
// ROTAS PROTEGIDAS (AUTH)
// ============================================================

// Criar pagamento
router.post('/create', auth, paymentController.createPayment);

// Buscar status do pagamento por ID
router.get('/status/:id', auth, paymentController.getPaymentStatus);

// Buscar pagamento por payment_id (NOWPayments)
router.get('/payment/:paymentId', auth, paymentController.getPaymentByPaymentId);

// Listar pagamentos do usuário
router.get('/list', auth, paymentController.listPayments);

// Cancelar pagamento
router.post('/cancel/:id', auth, paymentController.cancelPayment);

// Gerar fatura/recibo
router.get('/invoice/:id', auth, paymentController.generateInvoice);

// ============================================================
// ROTAS ADMIN (AUTH + ADMIN)
// ============================================================

// Middleware para verificar se é admin
const isAdmin = async (req, res, next) => {
  try {
    // Verificar se o usuário está autenticado
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }
    
    // Verificar se é admin (usando user_type ou is_admin)
    const isUserAdmin = req.user.is_admin === true || req.user.user_type === 'admin';
    
    if (!isUserAdmin) {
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

// Listar todos os pagamentos (admin)
router.get('/admin/all', auth, isAdmin, paymentController.listAllPayments);

// Estatísticas de pagamentos (admin)
router.get('/admin/stats', auth, isAdmin, paymentController.getPaymentStats);

// Atualizar status manualmente (admin)
router.put('/admin/update/:id', auth, isAdmin, paymentController.updatePaymentStatus);

// Buscar pagamento por ID (admin)
router.get('/admin/:id', auth, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const PaymentModel = require('../models/Payment');
    
    // Buscar por ID ou payment_id
    let payment = await PaymentModel.findById(id);
    if (!payment) {
      payment = await PaymentModel.findByPaymentId(id);
    }
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }
    
    // Buscar dados do usuário
    const UserModel = require('../models/User');
    const user = await UserModel.findById(payment.user_id);
    
    res.json({
      success: true,
      payment,
      user: user ? {
        id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan
      } : null
    });
  } catch (error) {
    console.error('❌ Erro ao buscar pagamento:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar pagamento',
      error: error.message
    });
  }
});

// Deletar pagamento (admin)
router.delete('/admin/:id', auth, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const PaymentModel = require('../models/Payment');
    
    const payment = await PaymentModel.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }
    
    await PaymentModel.delete(id);
    
    res.json({
      success: true,
      message: 'Pagamento deletado com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao deletar pagamento:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao deletar pagamento',
      error: error.message
    });
  }
});

// ============================================================
// ROTAS ADICIONAIS PARA COMPATIBILIDADE
// ============================================================

// Webhook alternativo para NowPayments (mantido para compatibilidade)
router.post('/webhook', async (req, res) => {
  try {
    // Redirecionar para o handler principal
    await paymentController.handleIPN(req, res);
  } catch (error) {
    console.error('❌ Erro no webhook alternativo:', error);
    res.status(500).json({
      success: false,
      message: 'Erro no processamento do webhook'
    });
  }
});

// Rota para verificar integridade do sistema
router.get('/health', (req, res) => {
  const PaymentModel = require('../models/Payment');
  
  res.json({
    success: true,
    message: '✅ Sistema de pagamentos saudável',
    timestamp: new Date().toISOString(),
    config: {
      nowpayments_enabled: !!process.env.NOWPAYMENTS_API_KEY,
      webhook_url: process.env.WEBHOOK_URL || 'Não configurado'
    }
  });
});

module.exports = router;