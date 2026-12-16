/**
 * Modelo User - APENAS findByPk (usado na linha 496 do admin.js)
 */
const { query } = require('../config/database');

// Objeto simples com o método findByPk
const User = {
  findByPk: async (id) => {
    try {
      if (!id) {
        console.log('⚠️ [User.findByPk] ID não fornecido');
        return null;
      }

      console.log(`🔍 [User.findByPk] Buscando usuário ID: ${id}`);

      const result = await query('SELECT * FROM users WHERE id = ?', [id]);

      if (result.length === 0) {
        console.log(`⚠️ [User.findByPk] Usuário ${id} não encontrado`);
        return null;
      }

      const row = result[0];
      console.log(`✅ [User.findByPk] Usuário encontrado: ${row.email}`);

      // Retorna um objeto com os dados do usuário
      return {
        id: row.id,
        email: row.email,
        user_type: row.user_type,
        is_active: row.is_active === 1,
        is_verified: row.is_verified === 1,
        created_at: row.created_at,
        last_login: row.last_login
      };
    } catch (error) {
      console.error('❌ [User.findByPk] Erro:', error);
      return null;
    }
  }
};

module.exports = User;
