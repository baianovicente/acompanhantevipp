const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Referral {
  // ============================================================
  // CRIAR INDICAÇÃO
  // ============================================================
  static async create(data) {
    const id = data.id || uuidv4();
    
    const sql = `
      INSERT INTO referrals (
        id, referrer_id, referred_id, referral_code, status,
        bonus_amount, bonus_paid, metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    const params = [
      id,
      data.referrerId || data.referrer_id,
      data.referredId || data.referred_id,
      data.referralCode || data.referral_code,
      data.status || 'pending',
      data.bonusAmount || data.bonus_amount || 100.00,
      data.bonusPaid || data.bonus_paid || 0,
      data.metadata ? JSON.stringify(data.metadata) : null
    ];

    const result = await query(sql, params);
    return result.insertId || id;
  }

  // ============================================================
  // BUSCAR POR ID
  // ============================================================
  static async findById(id) {
    const sql = `
      SELECT r.*, 
        u1.email as referrer_email, 
        u1.user_type as referrer_type,
        u2.email as referred_email,
        u2.user_type as referred_type,
        u2.plan as referred_plan,
        u2.plan_expires_at as referred_plan_expires
      FROM referrals r
      LEFT JOIN users u1 ON r.referrer_id = u1.id
      LEFT JOIN users u2 ON r.referred_id = u2.id
      WHERE r.id = ?
    `;
    const result = await query(sql, [id]);
    return result && result[0] ? result[0] : null;
  }

  // ============================================================
  // BUSCAR POR REFERENCIADOR
  // ============================================================
  static async findByReferrer(referrerId, options = {}) {
    const { page = 1, limit = 20, status = null } = options;
    const offset = (page - 1) * limit;
    
    let whereClause = 'r.referrer_id = ?';
    let params = [referrerId];
    
    if (status) {
      whereClause += ' AND r.status = ?';
      params.push(status);
    }
    
    // Contar total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM referrals r WHERE ${whereClause}`,
      params
    );
    const total = countResult && countResult[0] ? parseInt(countResult[0].total) : 0;
    
    // Buscar dados
    const rows = await query(
      `SELECT r.*,
        u.id as referred_id,
        u.email as referred_email,
        u.user_type as referred_type,
        u.plan as referred_plan,
        u.plan_expires_at as referred_plan_expires,
        u.created_at as referred_joined_at,
        DATE_FORMAT(r.created_at, '%d/%m/%Y %H:%i') as formatted_date
      FROM referrals r
      LEFT JOIN users u ON r.referred_id = u.id
      WHERE ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `,
      [...params, parseInt(limit), parseInt(offset)]
    );
    
    return {
      referrals: rows || [],
      total: total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    };
  }

  // ============================================================
  // BUSCAR POR REFERENCIADO
  // ============================================================
  static async findByReferred(referredId) {
    const sql = `
      SELECT r.*,
        u.id as referrer_id,
        u.email as referrer_email,
        u.user_type as referrer_type
      FROM referrals r
      LEFT JOIN users u ON r.referrer_id = u.id
      WHERE r.referred_id = ?
    `;
    const result = await query(sql, [referredId]);
    return result || [];
  }

  // ============================================================
  // BUSCAR POR CÓDIGO
  // ============================================================
  static async findByCode(code) {
    const sql = 'SELECT * FROM referrals WHERE referral_code = ?';
    const result = await query(sql, [code]);
    return result && result[0] ? result[0] : null;
  }

  // ============================================================
  // ATUALIZAR STATUS
  // ============================================================
  static async updateStatus(id, status, data = {}) {
    const { bonusAmount, bonusPaid } = data;
    
    let sql = 'UPDATE referrals SET status = ?, updated_at = NOW()';
    let params = [status];
    
    if (bonusAmount !== undefined) {
      sql += ', bonus_amount = ?';
      params.push(bonusAmount);
    }
    
    if (bonusPaid !== undefined) {
      sql += ', bonus_paid = ?';
      params.push(bonusPaid);
    }
    
    sql += ' WHERE id = ?';
    params.push(id);
    
    await query(sql, params);
  }

  // ============================================================
  // CONTAR INDICAÇÕES POR STATUS
  // ============================================================
  static async countByStatus(referrerId) {
    const sql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) as canceled,
        SUM(CASE WHEN bonus_paid = 1 THEN 1 ELSE 0 END) as bonus_paid
      FROM referrals
      WHERE referrer_id = ?
    `;
    const result = await query(sql, [referrerId]);
    return result && result[0] ? result[0] : {
      total: 0,
      pending: 0,
      active: 0,
      completed: 0,
      canceled: 0,
      bonus_paid: 0
    };
  }

  // ============================================================
  // CONTAR INDICAÇÕES ATIVAS (PARA META DE 10)
  // ============================================================
  static async countActive(referrerId) {
    const sql = `
      SELECT COUNT(*) as active_count
      FROM referrals
      WHERE referrer_id = ? AND status = 'active'
    `;
    const result = await query(sql, [referrerId]);
    return result && result[0] ? parseInt(result[0].active_count) : 0;
  }

  // ============================================================
  // VERIFICAR SE ATINGIU META (10 ATIVAS)
  // ============================================================
  static async hasReachedGoal(referrerId) {
    const activeCount = await this.countActive(referrerId);
    return activeCount >= 10;
  }

  // ============================================================
  // PROCESSAR BÔNUS QUANDO ATINGIR 10 INDICAÇÕES ATIVAS
  // ============================================================
  static async processGoalBonus(referrerId) {
    try {
      // Verificar se já recebeu o bônus
      const stats = await this.countByStatus(referrerId);
      if (stats.bonus_paid > 0) {
        console.log(`⚠️ Usuário ${referrerId} já recebeu o bônus de indicação`);
        return null;
      }

      // Verificar se atingiu a meta
      const reached = await this.hasReachedGoal(referrerId);
      if (!reached) {
        console.log(`⚠️ Usuário ${referrerId} ainda não atingiu a meta de 10 indicações ativas`);
        return null;
      }

      // Adicionar bônus de R$ 100,00
      const bonusAmount = 100.00;
      
      // Atualizar wallet do usuário
      await query(
        'UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?',
        [bonusAmount, referrerId]
      );

      // Marcar bônus como pago
      await query(
        'UPDATE referrals SET bonus_paid = 1, bonus_amount = ? WHERE referrer_id = ? AND status = "active"',
        [bonusAmount, referrerId]
      );

      console.log(`💰 Bônus de R$ ${bonusAmount} pago para usuário ${referrerId} por 10 indicações ativas!`);
      
      return {
        user_id: referrerId,
        bonus_amount: bonusAmount,
        active_indications: await this.countActive(referrerId)
      };
    } catch (error) {
      console.error('❌ Erro ao processar bônus de meta:', error);
      return null;
    }
  }

  // ============================================================
  // RANKING DE INDICAÇÕES
  // ============================================================
  static async getRanking(limit = 10) {
    const sql = `
      SELECT 
        u.id,
        u.email,
        u.user_type,
        COUNT(r.id) as total_indications,
        SUM(CASE WHEN r.status = 'active' THEN 1 ELSE 0 END) as active_indications,
        SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) as completed_indications,
        SUM(CASE WHEN r.bonus_paid = 1 THEN r.bonus_amount ELSE 0 END) as total_earned
      FROM users u
      LEFT JOIN referrals r ON u.id = r.referrer_id
      WHERE u.is_active = 1
      GROUP BY u.id
      HAVING total_indications > 0
      ORDER BY active_indications DESC, total_indications DESC
      LIMIT ?
    `;
    const result = await query(sql, [limit]);
    return result || [];
  }

  // ============================================================
  // ESTATÍSTICAS DO SISTEMA (ADMIN)
  // ============================================================
  static async getSystemStats() {
    const sql = `
      SELECT 
        COUNT(*) as total_referrals,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) as canceled,
        SUM(CASE WHEN bonus_paid = 1 THEN bonus_amount ELSE 0 END) as total_bonus_paid
      FROM referrals
    `;
    const result = await query(sql);
    return result && result[0] ? result[0] : {
      total_referrals: 0,
      pending: 0,
      active: 0,
      completed: 0,
      canceled: 0,
      total_bonus_paid: 0
    };
  }

  // ============================================================
  // VERIFICAR SE JÁ INDICOU
  // ============================================================
  static async hasReferred(referrerId, referredId) {
    const sql = 'SELECT id FROM referrals WHERE referrer_id = ? AND referred_id = ?';
    const result = await query(sql, [referrerId, referredId]);
    return result && result.length > 0;
  }

  // ============================================================
  // GERAR CÓDIGO DE INDICAÇÃO ÚNICO
  // ============================================================
  static generateReferralCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}

module.exports = Referral;