const Referral = require('../models/Referral');
const User = require('../models/User');
const { query } = require('../config/database');

// ============================================================
// META DE INDICAÇÃO
// ============================================================
const GOAL = 10; // 10 indicações ativas
const BONUS_AMOUNT = 100.00; // R$ 100,00

// ============================================================
// 1. GERAR LINK DE INDICAÇÃO
// ============================================================
exports.generateLink = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    console.log('🔗 [REFERRAL] Gerando link para usuário:', userId);

    const userResult = await query('SELECT * FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Usuário não encontrado' 
      });
    }

    let referralCode = user.referral_code;
    if (!referralCode) {
      referralCode = Referral.generateReferralCode();
      await query('UPDATE users SET referral_code = ? WHERE id = ?', [referralCode, userId]);
    }

    const websiteUrl = process.env.WEBSITE_URL || 'https://acompanhantevipp.com';
    const link = `${websiteUrl}/ref/${referralCode}`;

    res.json({
      success: true,
      data: {
        code: referralCode,
        link: link,
        shareText: `🎯 Indique 10 amigos e ganhe R$ ${BONUS_AMOUNT},00! Use meu link para se cadastrar no AcompanhanteVIPP: ${link}`
      }
    });

  } catch (error) {
    console.error('❌ Erro ao gerar link:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao gerar link de indicação',
      error: error.message 
    });
  }
};

// ============================================================
// 2. REGISTRAR INDICAÇÃO
// ============================================================
exports.registerReferral = async function(req, res) {
  try {
    const { referralCode } = req.params;
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    console.log('📝 [REFERRAL] Registrando indicação:', { referralCode, userId });

    const referrerResult = await query(
      'SELECT * FROM users WHERE referral_code = ? AND is_active = 1',
      [referralCode]
    );
    const referrer = referrerResult && referrerResult[0] ? referrerResult[0] : null;

    if (!referrer) {
      return res.status(404).json({ 
        success: false, 
        message: 'Código de indicação inválido' 
      });
    }

    if (referrer.id === userId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Você não pode se indicar' 
      });
    }

    const existing = await Referral.findByReferred(userId);
    if (existing && existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Este usuário já foi indicado por alguém' 
      });
    }

    await Referral.create({
      referrerId: referrer.id,
      referredId: userId,
      referralCode: referralCode,
      status: 'pending'
    });

    await query('UPDATE users SET referred_by = ? WHERE id = ?', [referrer.id, userId]);

    // Verificar progresso da meta
    const activeCount = await Referral.countActive(referrer.id);
    const progress = Math.min((activeCount / GOAL) * 100, 100);

    res.json({
      success: true,
      message: 'Indicação registrada com sucesso!',
      data: {
        referrer: {
          id: referrer.id,
          email: referrer.email
        },
        status: 'pending',
        goal: GOAL,
        active_count: activeCount,
        progress: progress,
        bonus: BONUS_AMOUNT,
        message_goal: `Faltam ${Math.max(0, GOAL - activeCount)} indicações ativas para ganhar R$ ${BONUS_AMOUNT},00`
      }
    });

  } catch (error) {
    console.error('❌ Erro ao registrar indicação:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao registrar indicação',
      error: error.message 
    });
  }
};

// ============================================================
// 3. ESTATÍSTICAS DO USUÁRIO
// ============================================================
exports.getUserStats = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;
    console.log('📊 [REFERRAL] getUserStats - userId:', userId);

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    console.log('📊 [REFERRAL] Buscando estatísticas para:', userId);

    // Buscar estatísticas
    const stats = await Referral.countByStatus(userId);
    console.log('📊 [REFERRAL] Stats:', stats);

    // Contar indicações ativas (para meta)
    const activeCount = await Referral.countActive(userId);
    const reachedGoal = activeCount >= GOAL;
    const progress = Math.min((activeCount / GOAL) * 100, 100);

    // Buscar indicações
    const referrals = await Referral.findByReferrer(userId, { limit: 100 });
    console.log('📊 [REFERRAL] Referrals count:', referrals.referrals?.length || 0);

    // Calcular total ganho (só se atingiu a meta)
    let totalEarned = 0;
    if (stats.bonus_paid > 0) {
      totalEarned = BONUS_AMOUNT;
    }

    // Buscar código de indicação
    const userResult = await query('SELECT referral_code FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    const referralCode = user?.referral_code || null;

    const websiteUrl = process.env.WEBSITE_URL || 'https://acompanhantevipp.com';
    const link = referralCode ? `${websiteUrl}/ref/${referralCode}` : null;

    const responseData = {
      success: true,
      data: {
        total: parseInt(stats.total || 0),
        pending: parseInt(stats.pending || 0),
        active: activeCount,
        completed: parseInt(stats.completed || 0),
        canceled: parseInt(stats.canceled || 0),
        bonus_paid: parseInt(stats.bonus_paid || 0),
        total_earned: totalEarned,
        referral_code: referralCode,
        referral_link: link,
        // Meta
        goal: GOAL,
        goal_progress: progress,
        goal_reached: reachedGoal,
        goal_bonus: BONUS_AMOUNT,
        goal_message: reachedGoal 
          ? '🎉 Parabéns! Você atingiu a meta de 10 indicações ativas e ganhou R$ 100,00!' 
          : `🚀 Indique ${GOAL - activeCount} amigos para ganhar R$ ${BONUS_AMOUNT},00`
      }
    };

    console.log('📊 [REFERRAL] Resposta:', responseData);
    res.json(responseData);

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    console.error('❌ Stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar estatísticas',
      error: error.message,
      stack: error.stack
    });
  }
};

// ============================================================
// 4. LISTAR INDICAÇÕES
// ============================================================
exports.listReferrals = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;
    const { page = 1, limit = 20, status = null } = req.query;

    console.log('📋 [REFERRAL] listReferrals - userId:', userId);

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    const result = await Referral.findByReferrer(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      status: status
    });

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('❌ Erro ao listar indicações:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao listar indicações',
      error: error.message 
    });
  }
};

// ============================================================
// 5. RANKING DE INDICAÇÕES
// ============================================================
exports.getRanking = async function(req, res) {
  try {
    const { limit = 10 } = req.query;
    
    const ranking = await Referral.getRanking(parseInt(limit));

    res.json({
      success: true,
      data: ranking
    });

  } catch (error) {
    console.error('❌ Erro ao buscar ranking:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar ranking',
      error: error.message 
    });
  }
};

// ============================================================
// 6. VERIFICAR CÓDIGO (PÚBLICO)
// ============================================================
exports.verifyCode = async function(req, res) {
  try {
    const { code } = req.params;

    const userResult = await query(
      'SELECT id, email, user_type FROM users WHERE referral_code = ? AND is_active = 1',
      [code]
    );
    const user = userResult && userResult[0] ? userResult[0] : null;

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Código de indicação inválido' 
      });
    }

    res.json({
      success: true,
      data: {
        code: code,
        referrer: {
          id: user.id,
          email: user.email
        },
        message: `Código válido! Você será indicado por ${user.email}`
      }
    });

  } catch (error) {
    console.error('❌ Erro ao verificar código:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao verificar código',
      error: error.message 
    });
  }
};

// ============================================================
// 7. ESTATÍSTICAS DO SISTEMA (ADMIN)
// ============================================================
exports.getSystemStats = async function(req, res) {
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

    const stats = await Referral.getSystemStats();

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas do sistema:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar estatísticas do sistema',
      error: error.message 
    });
  }
};

// ============================================================
// 8. PROCESSAR INDICAÇÕES PENDENTES (ADMIN)
// ============================================================
exports.processPending = async function(req, res) {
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

    // Buscar indicações pendentes que devem virar ativas
    const pendingReferrals = await query(`
      SELECT r.* 
      FROM referrals r
      LEFT JOIN users u ON r.referred_id = u.id
      WHERE r.status = 'pending' 
        AND u.plan IS NOT NULL 
        AND u.plan != 'free'
        AND u.plan_expires_at > NOW()
    `);

    let processed = 0;
    for (const ref of pendingReferrals) {
      await Referral.updateStatus(ref.id, 'active', {
        bonusAmount: 0,
        bonusPaid: 0
      });
      
      // Verificar se o referenciador atingiu a meta
      await Referral.processGoalBonus(ref.referrer_id);
      processed++;
    }

    res.json({
      success: true,
      message: `${processed} indicações processadas com sucesso`,
      data: { processed }
    });

  } catch (error) {
    console.error('❌ Erro ao processar indicações:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao processar indicações',
      error: error.message 
    });
  }
};

// ============================================================
// 9. ATUALIZAR STATUS (ADMIN)
// ============================================================
exports.updateStatus = async function(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.userId || req.user?.id;

    const userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    
    if (!user || user.user_type !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Acesso negado. Apenas administradores.' 
      });
    }

    const validStatuses = ['pending', 'active', 'completed', 'canceled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Status inválido' 
      });
    }

    const referral = await Referral.findById(id);
    if (!referral) {
      return res.status(404).json({ 
        success: false, 
        message: 'Indicação não encontrada' 
      });
    }

    await Referral.updateStatus(id, status);

    // Se virou active, verificar meta
    if (status === 'active') {
      await Referral.processGoalBonus(referral.referrer_id);
    }

    res.json({
      success: true,
      message: 'Status atualizado com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao atualizar status',
      error: error.message 
    });
  }
};

// ============================================================
// 10. COMPARTILHAR INFORMAÇÕES
// ============================================================
exports.getShareInfo = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    const userResult = await query('SELECT referral_code FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    const referralCode = user?.referral_code;

    if (!referralCode) {
      return res.status(404).json({ 
        success: false, 
        message: 'Código de indicação não encontrado' 
      });
    }

    const websiteUrl = process.env.WEBSITE_URL || 'https://acompanhantevipp.com';
    const link = `${websiteUrl}/ref/${referralCode}`;
    const shareText = `🎯 Indique 10 amigos e ganhe R$ 100,00! Use meu link para se cadastrar no AcompanhanteVIPP: ${link}`;

    res.json({
      success: true,
      data: {
        code: referralCode,
        link: link,
        shareText: shareText,
        shareOptions: {
          whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
          telegram: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Indique 10 amigos e ganhe R$ 100,00 no AcompanhanteVIPP!')}`,
          twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
          facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
          email: `mailto:?subject=${encodeURIComponent('Indicação AcompanhanteVIPP')}&body=${encodeURIComponent(shareText)}`
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro ao obter informações de compartilhamento:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao obter informações de compartilhamento',
      error: error.message 
    });
  }
};