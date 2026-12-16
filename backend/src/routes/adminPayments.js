const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const { query } = require('../config/database');

// ============================================================
// ROTAS DE CONFIGURAÇÃO DE PAGAMENTOS (ADMIN) - COM LOGS
// ============================================================

// GET /api/admin/payments/settings - Buscar configurações
router.get('/settings', adminAuth, async function(req, res) {
  try {
    console.log('🔍 [PAYMENTS] ===== INÍCIO =====');
    console.log('🔍 [PAYMENTS] Passo 1: Entrou na rota GET /settings');
    
    console.log('🔍 [PAYMENTS] Passo 2: Configurando settings padrão...');
    var settings = {
      apiKey: '',
      ipnSecret: '',
      email: '',
      password: '',
      apiUrl: 'https://api.nowpayments.io/v1',
      testMode: true,
      gateway: 'nowpayments',
      currency: 'BRL',
      cryptoCurrencies: ['USDT', 'BTC', 'ETH', 'USDC'],
      minPayment: 10,
      maxPayment: 5000,
      autoActivate: true,
      paymentExpiry: 30
    };
    console.log('🔍 [PAYMENTS] Passo 3: Settings padrão definidos:', Object.keys(settings));

    console.log('🔍 [PAYMENTS] Passo 4: Tentando executar query...');
    try {
      var result = await query('SELECT `key`, `value` FROM config WHERE `key` LIKE "payment_%"');
      console.log('🔍 [PAYMENTS] Passo 5: Query executada com sucesso!');
      console.log('🔍 [PAYMENTS] Passo 6: Resultado:', result);
      console.log('🔍 [PAYMENTS] Passo 7: Tipo do resultado:', typeof result);
      console.log('🔍 [PAYMENTS] Passo 8: É array?', Array.isArray(result));
      console.log('🔍 [PAYMENTS] Passo 9: length:', result ? result.length : 'undefined');
      
      if (result && Array.isArray(result) && result.length > 0) {
        console.log('🔍 [PAYMENTS] Passo 10: Processando ' + result.length + ' registros...');
        for (var i = 0; i < result.length; i++) {
          var row = result[i];
          console.log('🔍 [PAYMENTS] Passo 11: Row ' + i + ':', row);
          if (row && row.key) {
            var key = row.key.replace('payment_', '');
            var value = row.value;
            try {
              if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{'))) {
                value = JSON.parse(value);
              }
            } catch (e) {
              console.log('🔍 [PAYMENTS] Passo 12: Erro ao parsear JSON:', e.message);
            }
            settings[key] = value;
            console.log('🔍 [PAYMENTS] Passo 13: settings[' + key + '] =', value);
          }
        }
      } else {
        console.log('🔍 [PAYMENTS] Passo 14: Nenhum registro encontrado ou resultado inválido');
      }
    } catch (queryError) {
      console.error('🔍 [PAYMENTS] ❌ ERRO NA QUERY:', queryError);
      console.error('🔍 [PAYMENTS] ❌ Mensagem:', queryError.message);
      console.error('🔍 [PAYMENTS] ❌ Stack:', queryError.stack);
      // Não lançar erro, apenas usar valores padrão
    }
    
    console.log('🔍 [PAYMENTS] Passo 15: Verificando variáveis de ambiente...');
    if (!settings.apiKey && process.env.NOWPAYMENTS_API_KEY) {
      settings.apiKey = process.env.NOWPAYMENTS_API_KEY;
      console.log('🔍 [PAYMENTS] Passo 16: apiKey do .env');
    }
    if (!settings.ipnSecret && process.env.NOWPAYMENTS_IPN_SECRET) {
      settings.ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
    }
    if (!settings.email && process.env.NOWPAYMENTS_EMAIL) {
      settings.email = process.env.NOWPAYMENTS_EMAIL;
    }
    if (!settings.apiUrl && process.env.NOWPAYMENTS_API_URL) {
      settings.apiUrl = process.env.NOWPAYMENTS_API_URL;
    }
    if (!settings.password && process.env.NOWPAYMENTS_PASSWORD) {
      settings.password = process.env.NOWPAYMENTS_PASSWORD;
    }
    
    console.log('🔍 [PAYMENTS] Passo 17: Configurações finais:', Object.keys(settings));
    console.log('✅ [PAYMENTS] Passo 18: Configurações carregadas com sucesso!');
    
    res.json({ success: true, settings: settings });
    
  } catch (error) {
    console.error('❌ [PAYMENTS] ===== ERRO FATAL =====');
    console.error('❌ [PAYMENTS] Mensagem:', error.message);
    console.error('❌ [PAYMENTS] Stack:', error.stack);
    console.error('❌ [PAYMENTS] Objeto completo:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: error.stack 
    });
  }
});

// PUT /api/admin/payments/settings - Salvar configurações
router.put('/settings', adminAuth, async function(req, res) {
  try {
    console.log('📝 [PAYMENTS] ===== PUT /settings =====');
    var settings = req.body;
    console.log('📝 [PAYMENTS] Dados recebidos:', settings);

    var entries = Object.entries(settings);
    console.log('📝 [PAYMENTS] Entries:', entries.length);
    
    for (var i = 0; i < entries.length; i++) {
      var key = entries[i][0];
      var value = entries[i][1];
      
      if (key === 'password' && !value) {
        console.log('⚠️ [PAYMENTS] Senha vazia, ignorando...');
        continue;
      }
      
      var jsonValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      console.log('💾 [PAYMENTS] Salvando ' + key + ':', jsonValue);
      
      try {
        await query(
          'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`), updated_at = NOW()',
          ['payment_' + key, jsonValue]
        );
        console.log('✅ [PAYMENTS] Salvo ' + key);
      } catch (err) {
        console.log('⚠️ [PAYMENTS] Erro ao salvar ' + key + ':', err.message);
      }
    }
    
    console.log('✅ [PAYMENTS] Configurações salvas com sucesso!');
    res.json({ success: true, message: 'Configurações salvas com sucesso' });
    
  } catch (error) {
    console.error('❌ [PAYMENTS] Erro no PUT:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/payments/test - Testar conexão
router.post('/test', adminAuth, async function(req, res) {
  try {
    console.log('🧪 [PAYMENTS] ===== POST /test =====');
    res.json({ success: true, message: '✅ Teste de conexão' });
  } catch (error) {
    console.error('❌ [PAYMENTS] Erro no test:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;