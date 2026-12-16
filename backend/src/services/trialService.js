const { pool } = require('../config/database');

const TRIAL_DAYS = 30;
const WARNING_DAYS = [10, 5, 3, 1];

/**
 * Inicia o período de trial (30 dias grátis)
 * NUNCA CRIA PERFIL - apenas ATUALIZA o existente
 */
async function startTrial(userId) {
  console.log(`🎁 [TRIAL] Iniciando período grátis de ${TRIAL_DAYS} dias para usuário ${userId}`);
  
  try {
    // VERIFICAR SE O PERFIL EXISTE
    const profileCheck = await pool.query(
      'SELECT id FROM profiles WHERE user_id = $1',
      [userId]
    );
    
    if (profileCheck.rows.length === 0) {
      console.log(`❌ [TRIAL] Perfil NÃO encontrado para usuário ${userId}!`);
      console.log(`❌ [TRIAL] O perfil deve ser criado ANTES de chamar startTrial.`);
      console.log(`❌ [TRIAL] NÃO vou criar perfil automaticamente.`);
      throw new Error('Perfil não encontrado. Crie o perfil antes de iniciar o trial.');
    }
    
    console.log(`✅ [TRIAL] Perfil encontrado para usuário ${userId}`);
    
    // VERIFICAR SE JÁ TEM TRIAL ATIVO
    const existingTrial = await pool.query(
      'SELECT id FROM user_trials WHERE user_id = $1 AND is_active = true',
      [userId]
    );
    
    if (existingTrial.rows.length > 0) {
      console.log(`⚠️ [TRIAL] Usuário ${userId} já tem trial ativo`);
      return {
        success: true,
        message: 'Trial já está ativo',
        trial: existingTrial.rows[0]
      };
    }
    
    // CRIAR O TRIAL
    const result = await pool.query(
      `INSERT INTO user_trials (
        id, user_id, start_date, end_date, is_active, created_at, updated_at
      ) VALUES (
        gen_random_uuid(), $1, NOW(), NOW() + INTERVAL '${TRIAL_DAYS} days', true, NOW(), NOW()
      ) RETURNING id, start_date, end_date`,
      [userId]
    );
    
    // APENAS ATUALIZAR - NUNCA CRIAR PERFIL!
    await pool.query(
      `UPDATE profiles SET 
        is_visible = true,
        is_available = true,
        updated_at = NOW()
      WHERE user_id = $1`,
      [userId]
    );
    
    console.log(`✅ [TRIAL] Trial ativado até ${result.rows[0].end_date}`);
    
    return {
      success: true,
      message: `Período de teste de ${TRIAL_DAYS} dias ativado!`,
      trial: result.rows[0]
    };
    
  } catch (error) {
    console.error('❌ [TRIAL] Erro:', error.message);
    throw error;
  }
}

/**
 * Verifica status do trial e retorna avisos
 */
async function checkTrialStatus(userId) {
  try {
    const result = await pool.query(
      `SELECT 
        id, start_date, end_date, is_active,
        EXTRACT(DAY FROM (NOW() - start_date)) as days_used,
        EXTRACT(DAY FROM (end_date - NOW())) as days_remaining
      FROM user_trials 
      WHERE user_id = $1 AND is_active = true
      ORDER BY created_at DESC
      LIMIT 1`,
      [userId]
    );
    
    if (result.rows.length === 0) {
      return {
        has_trial: false,
        is_active: false,
        message: 'Nenhum trial ativo'
      };
    }
    
    const trial = result.rows[0];
    const daysRemaining = Math.ceil(parseFloat(trial.days_remaining) || 0);
    const daysUsed = Math.floor(parseFloat(trial.days_used) || 0);
    const expired = daysRemaining <= 0;
    
    // Gerar mensagem de aviso baseada nos dias restantes
    let warningMessage = null;
    let warningType = null;
    let urgency = 'low';
    
    if (expired) {
      warningMessage = '❌ Seu período de teste expirou! Renove agora para continuar usando.';
      warningType = 'expired';
      urgency = 'critical';
    } else if (daysRemaining === 1) {
      warningMessage = '⏰ ÚLTIMO DIA! Renove agora e continue usando o site!';
      warningType = 'last_day';
      urgency = 'critical';
    } else if (daysRemaining === 3) {
      warningMessage = '🔥 Faltam apenas 3 dias! Renove seu plano agora!';
      warningType = 'three_days';
      urgency = 'high';
    } else if (daysRemaining === 5) {
      warningMessage = '⚠️ Faltam 5 dias para seu trial expirar! Renove já!';
      warningType = 'five_days';
      urgency = 'medium';
    } else if (daysRemaining === 10) {
      warningMessage = '📢 Faltam 10 dias! Renove seu plano para continuar usando o site.';
      warningType = 'ten_days';
      urgency = 'low';
    }
    
    return {
      has_trial: true,
      is_active: trial.is_active,
      start_date: trial.start_date,
      end_date: trial.end_date,
      days_used: daysUsed,
      days_remaining: daysRemaining,
      expired: expired,
      warning_message: warningMessage,
      warning_type: warningType,
      urgency: urgency,
      percent_used: Math.round((daysUsed / TRIAL_DAYS) * 100)
    };
    
  } catch (error) {
    console.error('❌ [TRIAL] Erro:', error);
    throw error;
  }
}

/**
 * Expira o trial e oculta o perfil
 */
async function expireTrial(userId) {
  console.log(`⏰ [TRIAL] Expirando trial do usuário ${userId}`);
  
  try {
    await pool.query(
      `UPDATE user_trials SET 
        is_active = false,
        updated_at = NOW()
      WHERE user_id = $1 AND is_active = true`,
      [userId]
    );
    
    await pool.query(
      `UPDATE profiles SET 
        is_visible = false,
        is_available = false,
        is_highlight = false,
        updated_at = NOW()
      WHERE user_id = $1`,
      [userId]
    );
    
    console.log(`✅ [TRIAL] Trial expirado! Perfil offline.`);
    
    return {
      success: true,
      message: 'Período de teste expirado. Perfil oculto.',
      profile_offline: true
    };
    
  } catch (error) {
    console.error('❌ [TRIAL] Erro ao expirar:', error);
    throw error;
  }
}

/**
 * Verifica e expira trials vencidos (roda automaticamente)
 */
async function checkAndExpireTrials() {
  console.log(`🔄 [TRIAL] Verificando trials vencidos...`);
  
  try {
    const expiredTrials = await pool.query(
      `SELECT user_id, end_date 
      FROM user_trials 
      WHERE is_active = true 
        AND end_date < NOW()`
    );
    
    if (expiredTrials.rows.length === 0) {
      console.log(`✅ [TRIAL] Nenhum trial vencido`);
      return { success: true, expired_count: 0 };
    }
    
    console.log(`⚠️ [TRIAL] ${expiredTrials.rows.length} trials vencidos`);
    
    for (const trial of expiredTrials.rows) {
      await expireTrial(trial.user_id);
    }
    
    return {
      success: true,
      expired_count: expiredTrials.rows.length
    };
    
  } catch (error) {
    console.error('❌ [TRIAL] Erro:', error);
    throw error;
  }
}

/**
 * Cria um aviso de renovação para exibir no frontend
 */
function getRenewalMessage(daysRemaining) {
  const messages = {
    10: '📢 Faltam 10 dias! Renove seu plano para continuar usando o site.',
    5: '⚠️ Faltam 5 dias para seu trial expirar! Renove já!',
    3: '🔥 Últimos 3 dias! Renove agora e não perca nada!',
    1: '⏰ ÚLTIMO DIA! Renove agora mesmo para continuar usando!',
    0: '❌ Trial expirado! Clique aqui para renovar e voltar a usar.'
  };
  
  return messages[daysRemaining] || null;
}

module.exports = {
  startTrial,
  checkTrialStatus,
  expireTrial,
  checkAndExpireTrials,
  getRenewalMessage,
  TRIAL_DAYS,
  WARNING_DAYS
};