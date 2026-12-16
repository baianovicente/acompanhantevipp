const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// ============================================================
// ROTA PÚBLICA - LISTAR PLANOS (SEM AUTENTICAÇÃO)
// ============================================================
router.get('/', async function(req, res) {
  try {
    console.log('📋 [PLANS] Buscando planos...');

    var plans = [];

    try {
      var result = await query(`
        SELECT \`key\`, \`value\` FROM config WHERE \`key\` LIKE 'plan_%'
      `);

      if (result && result.length > 0) {
        var plansMap = {};
        for (var i = 0; i < result.length; i++) {
          var row = result[i];
          var key = row.key.replace('plan_', '');
          var parts = key.split('_');
          var planId = parts[0];
          var field = parts.slice(1).join('_');
          if (!plansMap[planId]) plansMap[planId] = { id: planId };
          var value = row.value;
          try {
            value = JSON.parse(value);
          } catch (e) {
            // Mantém como string
          }
          plansMap[planId][field] = value;
        }
        
        plans = Object.values(plansMap).map(function(plan) {
          return {
            id: plan.id,
            name: plan.name || 'Plano',
            price: parseFloat(plan.price) || 0,
            period: plan.period || 'mês',
            description: plan.description || '',
            features: plan.features || { whatsapp: false, verified: false, banner: false, photos: 5 },
            isActive: plan.isActive === true || plan.isActive === 'true',
            isPopular: plan.isPopular === true || plan.isPopular === 'true',
            isHighlight: plan.isHighlight === true || plan.isHighlight === 'true',
            badge: plan.badge || null
          };
        });
      }
    } catch (dbError) {
      console.log('⚠️ [PLANS] Erro ao buscar do banco:', dbError.message);
    }

    if (plans.length === 0) {
      console.log('📋 [PLANS] Usando planos padrão');
      plans = [
        {
          id: 'basic',
          name: 'Básico',
          price: 0,
          period: 'mês',
          description: 'Comece sua jornada',
          features: {
            whatsapp: false,
            verified: false,
            banner: false,
            photos: 5
          },
          isActive: true,
          isPopular: false,
          isHighlight: false,
          badge: null
        },
        {
          id: 'essential',
          name: 'Essencial',
          price: 49.90,
          period: 'mês',
          description: 'Dê o próximo passo',
          features: {
            whatsapp: true,
            verified: false,
            banner: false,
            photos: 15
          },
          isActive: true,
          isPopular: false,
          isHighlight: false,
          badge: null
        },
        {
          id: 'premium',
          name: 'Premium',
          price: 99.90,
          period: 'mês',
          description: 'Para se destacar',
          features: {
            whatsapp: true,
            verified: true,
            banner: true,
            photos: 50
          },
          isActive: true,
          isPopular: true,
          isHighlight: false,
          badge: 'MAIS POPULAR'
        },
        {
          id: 'vip',
          name: 'VIP',
          price: 199.90,
          period: 'mês',
          description: 'O máximo em visibilidade',
          features: {
            whatsapp: true,
            verified: true,
            banner: true,
            photos: 999
          },
          isActive: true,
          isPopular: false,
          isHighlight: true,
          badge: '🏆 EXCLUSIVO'
        }
      ];
    }

    console.log('✅ [PLANS] ' + plans.length + ' planos encontrados');
    
    res.json({
      success: true,
      plans: plans
    });

  } catch (error) {
    console.error('❌ [PLANS] Erro:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao carregar planos',
      details: error.message
    });
  }
});

// ============================================================
// ROTA PUT PARA PLANOS (SALVAR PLANOS - ADMIN)
// ============================================================
router.put('/:planId', async function(req, res) {
  try {
    var planId = req.params.planId;
    var body = req.body;
    var name = body.name;
    var price = body.price;
    var features = body.features;
    var isActive = body.isActive;
    
    console.log('📝 [PLANS PUT] Atualizando plano ' + planId + '...');
    
    var queries = [
      { key: 'plan_' + planId + '_name', value: JSON.stringify(name) },
      { key: 'plan_' + planId + '_price', value: JSON.stringify(String(price)) },
      { key: 'plan_' + planId + '_features', value: JSON.stringify(features) },
      { key: 'plan_' + planId + '_isActive', value: JSON.stringify(String(isActive)) }
    ];
    
    for (var i = 0; i < queries.length; i++) {
      var q = queries[i];
      await query(
        'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`), updated_at = NOW()',
        [q.key, q.value]
      );
    }
    
    console.log('✅ Plano ' + planId + ' atualizado com sucesso!');
    res.json({ success: true, message: 'Plano atualizado com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao atualizar plano:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// ROTA PÚBLICA PARA PLANOS (HOME) - /api/plans/public
// ============================================================
router.get('/public', async function(req, res) {
  try {
    console.log('📋 [PUBLIC PLANS] Buscando planos para a home...');
    
    var result = await query(`
      SELECT \`key\`, \`value\` FROM config WHERE \`key\` LIKE 'plan_%'
    `);
    
    if (!result || result.length === 0) {
      var defaultPlans = [
        { id: 'basic', name: 'Básico', price: 0, features: { photos: 5, whatsapp: false, verified: false, banner: false }, isActive: true, period: 'mês', description: 'Comece sua jornada' },
        { id: 'essential', name: 'Essencial', price: 49.90, features: { photos: 15, whatsapp: true, verified: false, banner: false }, isActive: true, period: 'mês', description: 'Dê o próximo passo' },
        { id: 'premium', name: 'Premium', price: 99.90, features: { photos: 50, whatsapp: true, verified: true, banner: true }, isActive: true, period: 'mês', description: 'Para se destacar' },
        { id: 'vip', name: 'VIP', price: 199.90, features: { photos: 999, whatsapp: true, verified: true, banner: true }, isActive: true, period: 'mês', description: 'O máximo em visibilidade' }
      ];
      return res.json({ success: true, plans: defaultPlans });
    }
    
    var plansMap = {};
    for (var i = 0; i < result.length; i++) {
      var row = result[i];
      var key = row.key.replace('plan_', '');
      var parts = key.split('_');
      var planId = parts[0];
      var field = parts.slice(1).join('_');
      if (!plansMap[planId]) plansMap[planId] = { id: planId };
      var value = row.value;
      try {
        value = JSON.parse(value);
      } catch (e) {
        // Mantém como string
      }
      plansMap[planId][field] = value;
    }
    
    var plans = Object.values(plansMap).map(function(plan) {
      return {
        id: plan.id,
        name: plan.name || 'Plano',
        price: parseFloat(plan.price) || 0,
        features: plan.features || { photos: 5 },
        isActive: plan.isActive === true || plan.isActive === 'true',
        period: plan.period || 'mês',
        description: plan.description || ''
      };
    });
    
    console.log('✅ [PUBLIC PLANS] ' + plans.length + ' planos encontrados');
    res.json({ success: true, plans: plans });
  } catch (error) {
    console.error('❌ Erro em /plans/public:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;