const { pool } = require('../config/database');

/**
 * Verifica automaticamente um usuário e seu perfil
 * @param {string} userId - ID do usuário
 * @param {string} planType - Tipo do plano (basic, premium, vip, gold)
 * @returns {Promise<Object>} Resultado da verificação
 */
async function autoVerifyUser(userId, planType = 'premium') {
  console.log(`✅ [VERIFY] Verificando usuário ${userId} - Plano: ${planType}`);
  
  try {
    // 1. Verificar se o usuário existe
    const userCheck = await pool.query(
      'SELECT id, email, user_type, is_verified FROM users WHERE id = $1',
      [userId]
    );
    
    if (userCheck.rows.length === 0) {
      throw new Error('Usuário não encontrado');
    }
    
    const user = userCheck.rows[0];
    console.log(`📧 Usuário encontrado: ${user.email} (Verificado: ${user.is_verified})`);
    
    // 2. Atualizar o usuário como verificado
    await pool.query(
      'UPDATE users SET is_verified = true, updated_at = NOW() WHERE id = $1',
      [userId]
    );
    
    // 3. Atualizar o perfil como verificado
    const profileUpdate = await pool.query(
      'UPDATE profiles SET is_verified = true, updated_at = NOW() WHERE user_id = $1 RETURNING id, display_name',
      [userId]
    );
    
    // 4. Se for plano VIP, Premium ou Gold, ativar destaque
    if (planType === 'vip' || planType === 'premium' || planType === 'gold') {
      await pool.query(
        'UPDATE profiles SET is_highlight = true, updated_at = NOW() WHERE user_id = $1',
        [userId]
      );
      console.log(`✨ [VERIFY] Destaque ativado para ${user.email} (plano ${planType})`);
    }
    
    console.log(`✅ [VERIFY] Usuário ${user.email} verificado com sucesso!`);
    console.log(`✅ [VERIFY] Perfil ${profileUpdate.rows[0]?.display_name || 'sem nome'} também verificado!`);
    
    return {
      success: true,
      message: 'Usuário verificado automaticamente',
      user: {
        id: user.id,
        email: user.email,
        is_verified: true
      },
      profile: profileUpdate.rows[0] || null,
      plan: planType
    };
    
  } catch (error) {
    console.error('❌ [VERIFY] Erro ao verificar:', error);
    throw error;
  }
}

module.exports = { autoVerifyUser };
