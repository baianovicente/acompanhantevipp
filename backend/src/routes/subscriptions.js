const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { query } = require('../config/database');
const { autoVerifyUser } = require('../services/verifyUser');

// ============================================================
// OBTER ASSINATURA ATUAL DO USUÁRIO - CORRIGIDO
// ============================================================
router.get('/current', auth, async (req, res) => {
  try {
    const userId = req.userId;

    console.log('📝 [SUBSCRIPTION] Buscando assinatura para:', userId);

    // ✅ PASSO 1: Buscar o plano na tabela USERS
    const userResult = await query(
      'SELECT plan FROM users WHERE id = ?',
      [userId]
    );

    let userPlan = 'free';
    if (userResult && userResult.length > 0) {
      userPlan = userResult[0].plan || 'free';
    }
    console.log('📝 [SUBSCRIPTION] Plano do usuário:', userPlan);

    // ✅ PASSO 2: Buscar assinatura ativa (PRIORIDADE)
    const subscriptions = await query(
      `SELECT 
        s.*,
        p.id as plan_id,
        p.name as plan_name,
        p.price as plan_price,
        p.photos_limit,
        p.whatsapp_visible,
        p.verified_badge,
        p.banner_enabled,
        p.stories_enabled,
        p.featured_enabled,
        p.highlight_level,
        p.commission_rate,
        p.monthly_goal,
        p.goal_bonus,
        p.referral_required,
        p.referral_bonus
      FROM subscriptions s
      LEFT JOIN plans p ON s.plan_id = p.id
      WHERE s.user_id = ? AND s.status = 'active'
      ORDER BY s.created_at DESC
      LIMIT 1`,
      [userId]
    );

    // ✅ PASSO 3: Se tiver assinatura ativa, USA OS DADOS DA ASSINATURA
    if (subscriptions && subscriptions.length > 0) {
      const sub = subscriptions[0];
      
      // 🔥 USA O stories_enabled DO PLANO (não força baseado no userPlan)
      const storiesEnabled = sub.stories_enabled === 1;
      
      console.log('✅ Assinatura ativa encontrada:', {
        plan_name: sub.plan_name,
        stories_enabled: sub.stories_enabled,
        status: sub.status
      });

      const features = [
        `${sub.photos_limit || 8} fotos`,
      ];
      
      if (sub.whatsapp_visible) features.push('WhatsApp liberado');
      if (sub.verified_badge) features.push('Selo Verificado');
      if (sub.banner_enabled) features.push('Banner personalizado');
      if (storiesEnabled) features.push('Stories (5 por dia)');
      if (sub.featured_enabled) features.push(`Destaque VIP ${'⭐'.repeat(sub.highlight_level || 0)}`);

      // ✅ Retorna os dados da assinatura + plano
      return res.json({
        success: true,
        data: {
          ...sub,
          plan_id: sub.plan_id,
          plan_name: sub.plan_name || userPlan.charAt(0).toUpperCase() + userPlan.slice(1),
          plan: userPlan,
          price: parseFloat(sub.plan_price) || 0,
          stories_enabled: storiesEnabled,
          is_highlight: storiesEnabled,
          is_verified: sub.verified_badge === 1,
          is_active: sub.status === 'active',
          features,
          expires_at: sub.expires_at,
          started_at: sub.started_at
        }
      });
    }

    // ✅ PASSO 4: NÃO TEM ASSINATURA ATIVA - usar plano do usuário com FALLBACK
    console.log('📝 Nenhuma assinatura ativa, usando plano do usuário como fallback');
    
    // Buscar plano na tabela plans baseado no userPlan
    const planInfo = await query(
      'SELECT * FROM plans WHERE LOWER(name) = LOWER(?) OR LOWER(name) LIKE ? LIMIT 1',
      [userPlan, `%${userPlan}%`]
    );
    
    // 🔥 Para FREE, stories_enabled = 0 (não tem assinatura)
    const isFree = userPlan === 'free';
    
    const defaultPlan = {
      name: userPlan.charAt(0).toUpperCase() + userPlan.slice(1),
      price: 0,
      photos_limit: isFree ? 8 : 15,
      whatsapp_visible: !isFree,
      verified_badge: !isFree,
      banner_enabled: userPlan === 'vip' || userPlan === 'premium',
      stories_enabled: 0,
      featured_enabled: userPlan === 'vip' || userPlan === 'premium',
      highlight_level: isFree ? 0 : 1,
      commission_rate: isFree ? 10 : 15,
      monthly_goal: isFree ? 2000 : 3000,
      goal_bonus: isFree ? 0 : 50,
      referral_required: 10,
      referral_bonus: 100,
      is_active: true,
      status: 'inactive'
    };
    
    if (planInfo && planInfo.length > 0) {
      const p = planInfo[0];
      defaultPlan.name = p.name || defaultPlan.name;
      defaultPlan.price = p.price || defaultPlan.price;
      defaultPlan.photos_limit = p.photos_limit || defaultPlan.photos_limit;
      defaultPlan.whatsapp_visible = p.whatsapp_visible !== undefined ? p.whatsapp_visible : defaultPlan.whatsapp_visible;
      defaultPlan.verified_badge = p.verified_badge !== undefined ? p.verified_badge : defaultPlan.verified_badge;
      defaultPlan.banner_enabled = p.banner_enabled !== undefined ? p.banner_enabled : defaultPlan.banner_enabled;
      defaultPlan.stories_enabled = 0;
      defaultPlan.featured_enabled = p.featured_enabled !== undefined ? p.featured_enabled : defaultPlan.featured_enabled;
      defaultPlan.highlight_level = p.highlight_level || defaultPlan.highlight_level;
      defaultPlan.commission_rate = p.commission_rate || defaultPlan.commission_rate;
      defaultPlan.monthly_goal = p.monthly_goal || defaultPlan.monthly_goal;
      defaultPlan.goal_bonus = p.goal_bonus || defaultPlan.goal_bonus;
      defaultPlan.referral_required = p.referral_required || defaultPlan.referral_required;
      defaultPlan.referral_bonus = p.referral_bonus || defaultPlan.referral_bonus;
    }
    
    const features = [
      `${defaultPlan.photos_limit || 8} fotos`,
    ];
    if (defaultPlan.whatsapp_visible) features.push('WhatsApp liberado');
    if (defaultPlan.verified_badge) features.push('Selo Verificado');
    if (defaultPlan.banner_enabled) features.push('Banner personalizado');
    if (defaultPlan.stories_enabled) features.push('Stories (5 por dia)');
    if (defaultPlan.featured_enabled) features.push('Destaque VIP');
    
    console.log('📝 Retornando plano FALLBACK (sem assinatura):', {
      plan: userPlan,
      stories_enabled: defaultPlan.stories_enabled
    });

    return res.json({
      success: true,
      data: {
        ...defaultPlan,
        plan: userPlan,
        plan_id: null,
        status: 'inactive',
        features,
        is_active: false,
        is_highlight: false,
        is_verified: false,
        stories_enabled: 0
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar assinatura:', error);
    res.status(500).json({ error: 'Erro ao buscar assinatura' });
  }
});

// ============================================================
// CRIAR ASSINATURA
// ============================================================
router.post('/create', auth, async (req, res) => {
  try {
    const { plan_id, payment_method } = req.body;
    const userId = req.userId;

    console.log('📝 Criando assinatura:', { userId, plan_id, payment_method });

    const planResult = await query(
      `SELECT * FROM plans WHERE id = ? OR LOWER(name) = LOWER(?) OR LOWER(name) LIKE ?`,
      [plan_id, plan_id, `%${plan_id}%`]
    );

    if (!planResult || planResult.length === 0) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    const plan = planResult[0];
    const price = parseFloat(plan.price) || 0;

    // Verificar automaticamente se for plano pago
    if (plan_id === 'premium' || plan_id === 'vip' || plan_id === 'gold' || plan_id === 'essencial') {
      await autoVerifyUser(userId, plan_id);
      console.log(`✅ [SUBSCRIPTION] Usuário verificado automaticamente pelo plano ${plan_id}!`);
    }

    if (price === 0) {
      // Plano gratuito
      await query(
        `UPDATE profiles SET 
          banner_active = false,
          banner_contracted = false,
          banner_paid = false,
          is_highlight = false,
          is_verified = false
        WHERE user_id = ?`,
        [userId]
      );

      // Criar assinatura básica
      await query(
        `INSERT INTO subscriptions (id, user_id, plan_id, status, started_at, expires_at)
        VALUES (UUID(), ?, ?, 'active', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
        [userId, plan.id]
      );

      return res.json({
        success: true,
        message: 'Plano gratuito ativado!',
        plan_id
      });
    }

    // Plano pago - redirecionar para checkout
    res.json({
      success: true,
      message: 'Redirecionando para pagamento.',
      plan_id,
      redirect_url: `/checkout?plan=${plan_id}`
    });

  } catch (error) {
    console.error('❌ Erro ao criar assinatura:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// CONFIRMAR PAGAMENTO E VERIFICAR USUÁRIO
// ============================================================
router.post('/confirm-payment', auth, async (req, res) => {
  try {
    const { plan_id, transaction_id } = req.body;
    const userId = req.userId;

    console.log('💰 Confirmando pagamento:', { userId, plan_id, transaction_id });

    // Buscar o plano
    const planResult = await query(
      'SELECT * FROM plans WHERE LOWER(name) = LOWER(?) OR LOWER(name) LIKE ? LIMIT 1',
      [plan_id, `%${plan_id}%`]
    );

    if (!planResult || planResult.length === 0) {
      return res.status(404).json({ error: 'Plano não encontrado' });
    }

    const plan = planResult[0];

    // Registrar pagamento
    await query(
      `INSERT INTO payments (
        id, user_id, plan_type, transaction_id,
        status, amount, created_at
      ) VALUES (
        UUID(), ?, ?, ?,
        'confirmed', 
        ?,
        NOW()
      )`,
      [userId, plan_id, transaction_id, plan.price || 0]
    );

    // Atualizar perfil
    await query(
      `UPDATE profiles SET 
        banner_active = ${plan.banner_enabled ? 1 : 0},
        banner_contracted = true,
        banner_paid = true,
        banner_start_date = NOW(),
        banner_end_date = DATE_ADD(NOW(), INTERVAL 30 DAY),
        banner_visible = ${plan.banner_enabled ? 1 : 0},
        is_highlight = true,
        is_verified = ${plan.verified_badge ? 1 : 0}
      WHERE user_id = ?`,
      [userId]
    );

    // Verificar usuário
    await autoVerifyUser(userId, plan_id);
    console.log(`✅ [PAYMENT] Usuário verificado automaticamente após pagamento!`);

    // Criar assinatura
    await query(
      `INSERT INTO subscriptions (id, user_id, plan_id, status, started_at, expires_at)
      VALUES (UUID(), ?, ?, 'active', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [userId, plan.id]
    );

    res.json({
      success: true,
      message: 'Pagamento confirmado! Assinatura ativada.',
      plan_id
    });

  } catch (error) {
    console.error('❌ Erro ao confirmar pagamento:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// LISTAR ASSINATURAS DO USUÁRIO
// ============================================================
router.get('/list', auth, async (req, res) => {
  try {
    const userId = req.userId;

    const result = await query(
      `SELECT 
        u.id, u.email, u.is_verified as user_verified,
        p.*, p.is_verified as profile_verified
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?`,
      [userId]
    );

    const profile = result && result.length > 0 ? result[0] : {};

    // Buscar assinatura ativa
    const subResult = await query(
      `SELECT s.*, pl.name as plan_name, pl.stories_enabled
       FROM subscriptions s
       LEFT JOIN plans pl ON s.plan_id = pl.id
       WHERE s.user_id = ? AND s.status = 'active'
       LIMIT 1`,
      [userId]
    );

    const hasActiveSubscription = subResult && subResult.length > 0;

    res.json({
      success: true,
      subscription: {
        active: hasActiveSubscription,
        plan: hasActiveSubscription ? subResult[0].plan_name : 'Básico',
        end_date: hasActiveSubscription ? subResult[0].expires_at : null,
        days_remaining: hasActiveSubscription && subResult[0].expires_at ? 
          Math.ceil((new Date(subResult[0].expires_at) - new Date()) / (1000 * 60 * 60 * 24)) : 0,
        is_verified: profile.user_verified || profile.profile_verified || false,
        is_highlight: profile.is_highlight || false,
        stories_enabled: hasActiveSubscription ? (subResult[0].stories_enabled === 1) : false
      }
    });

  } catch (error) {
    console.error('❌ Erro ao listar assinaturas:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;