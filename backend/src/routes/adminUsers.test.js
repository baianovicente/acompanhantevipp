console.log("🔴🔴🔴 adminUsers.js FOI CARREGADO - VERSÃO FINAL!");
console.log("🚀🚀🚀 COM DESATIVAÇÃO DE ASSINATURA!");

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const adminAuth = require('../middleware/adminAuth');

// ==================== GET - LISTAR TODOS OS USUÁRIOS ====================
router.get('/', adminAuth, async (req, res) => {
  console.log('📥 [ADMIN] Buscando TODOS os usuários...');
  
  try {
    const [rows, fields] = await pool.query(`
      SELECT 
        u.id,
        u.email,
        u.user_type,
        u.role,
        u.is_active,
        u.is_verified,
        u.created_at,
        u.last_login,
        u.plan,
        DATE_FORMAT(u.plan_expires_at, '%Y-%m-%d %H:%i:%s') as plan_expires_at,
        p.id as profile_id,
        p.display_name,
        p.is_visible,
        p.category,
        p.avatar,
        p.phone,
        p.whatsapp,
        p.city,
        p.state,
        p.is_highlight,
        p.is_available,
        p.is_verified as profile_verified,
        p.description,
        p.age,
        p.rate_min,
        p.rate_max,
        p.cover_photo,
        p.photos,
        p.banner_active
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      ORDER BY u.user_type = 'admin' DESC, p.display_name ASC, u.created_at DESC
    `);
    
    console.log(`✅ [ADMIN] ${rows?.length || 0} usuários encontrados`);
    
    const users = (rows || []).map(row => {
      const displayName = row.display_name || row.email?.split('@')[0] || 'Sem nome';
      
      return {
        id: row.id,
        email: row.email,
        user_type: row.user_type,
        role: row.role || 'user',
        is_active: row.is_active === 1,
        is_verified: row.is_verified === 1,
        created_at: row.created_at,
        last_login: row.last_login,
        plan: row.plan || 'free',
        plan_expires_at: row.plan_expires_at || null,
        display_name: displayName,
        category: row.category || 'mulher',
        avatar: row.avatar || row.cover_photo || '/images/avatars/default-avatar.svg',
        phone: row.phone || '',
        whatsapp: row.whatsapp || '',
        city: row.city || '',
        state: row.state || '',
        is_highlight: row.is_highlight === 1,
        is_available: row.is_available === 1,
        is_verified_profile: row.profile_verified === 1,
        description: row.description || '',
        age: row.age || 0,
        rate_min: row.rate_min || 0,
        rate_max: row.rate_max || 0,
        cover_photo: row.cover_photo || '',
        photos: row.photos || [],
        banner_active: row.banner_active === 1,
        has_profile: row.profile_id !== null,
        is_super_admin: row.role === 'super_admin',
        profile: row.profile_id ? {
          id: row.profile_id,
          display_name: displayName,
          is_visible: row.is_visible !== 0,
          category: row.category || 'mulher',
          avatar: row.avatar || row.cover_photo || '/images/avatars/default-avatar.svg',
          phone: row.phone || '',
          whatsapp: row.whatsapp || '',
          city: row.city || '',
          state: row.state || '',
          is_highlight: row.is_highlight === 1,
          is_available: row.is_available === 1,
          is_verified: row.profile_verified === 1,
          description: row.description || '',
          age: row.age || 0,
          rate_min: row.rate_min || 0,
          rate_max: row.rate_max || 0,
          cover_photo: row.cover_photo || '',
          photos: row.photos || [],
          banner_active: row.banner_active === 1
        } : null
      };
    });
    
    const stats = {
      total: users.length,
      admins: users.filter(u => u.user_type === 'admin').length,
      acompanhantes: users.filter(u => u.user_type === 'acompanhante').length,
      usuarios: users.filter(u => u.user_type === 'user').length,
      ativos: users.filter(u => u.is_active === true).length,
      verificados: users.filter(u => u.is_verified === true).length,
      comWhatsApp: users.filter(u => u.whatsapp && u.whatsapp !== '').length,
      super_admins: users.filter(u => u.role === 'super_admin').length,
      planos: {
        free: users.filter(u => u.plan === 'free').length,
        essencial: users.filter(u => u.plan === 'essencial').length,
        vip: users.filter(u => u.plan === 'vip').length,
        premium: users.filter(u => u.plan === 'premium').length
      }
    };
    
    res.json({
      success: true,
      users: users,
      total: users.length,
      stats: stats
    });
    
  } catch (error) {
    console.error('❌ [ADMIN] Erro no GET:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== PUT - ATUALIZAR PLANO DO USUÁRIO ====================
router.put('/:id/plan', adminAuth, async (req, res) => {
  console.log(`📝 [ADMIN] Atualizando plano do usuário ID: ${req.params.id}`);
  
  try {
    const { id } = req.params;
    const { plan, plan_expires_at } = req.body;
    
    console.log(`📝 Plano: ${plan}`);
    console.log(`📝 Data de expiração enviada: ${plan_expires_at || 'NENHUMA (NULL)'}`);
    
    const validPlans = ['free', 'essencial', 'vip', 'premium'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ success: false, error: 'Plano inválido' });
    }
    
    const [userRows] = await pool.query('SELECT id, email, user_type, role FROM users WHERE id = ?', [id]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });
    }
    
    const user = userRows[0];
    if (user.role === 'super_admin') {
      return res.status(403).json({ success: false, error: '❌ Não é possível alterar o plano do Super Admin' });
    }
    
    let expiresAt = null;
    if (plan !== 'free' && plan_expires_at && plan_expires_at !== '' && plan_expires_at !== 'null') {
      expiresAt = plan_expires_at;
    }
    
    await pool.query('UPDATE users SET plan = ?, plan_expires_at = ?, updated_at = NOW() WHERE id = ?', [plan, expiresAt, id]);
    
    console.log(`📝 Atualizando perfil para o plano: ${plan}`);
    if (plan === 'premium') {
      await pool.query('UPDATE profiles SET is_highlight = 1, is_verified = 1, banner_active = 1, updated_at = NOW() WHERE user_id = ?', [id]);
      console.log(`✅ Perfil atualizado: is_highlight=1, is_verified=1, banner_active=1`);
    } else if (plan === 'vip') {
      await pool.query('UPDATE profiles SET is_highlight = 1, is_verified = 1, banner_active = 0, updated_at = NOW() WHERE user_id = ?', [id]);
      console.log(`✅ Perfil atualizado: is_highlight=1, is_verified=1, banner_active=0`);
    } else if (plan === 'essencial') {
      await pool.query('UPDATE profiles SET is_highlight = 1, is_verified = 0, banner_active = 0, updated_at = NOW() WHERE user_id = ?', [id]);
      console.log(`✅ Perfil atualizado: is_highlight=1, is_verified=0, banner_active=0`);
    } else {
      await pool.query('UPDATE profiles SET is_highlight = 0, is_verified = 0, banner_active = 0, updated_at = NOW() WHERE user_id = ?', [id]);
      console.log(`✅ Perfil atualizado: is_highlight=0, is_verified=0, banner_active=0 (PLANO FREE)`);
    }
    
    console.log(`📝 [ADMIN] Gerenciando assinatura para ${user.email}`);
    
    if (plan === 'free') {
      console.log(`🔥🔥🔥 DESATIVANDO ASSINATURA PARA FREE: ${user.email}`);
      const [result] = await pool.query('UPDATE subscriptions SET status = "cancelled", updated_at = NOW() WHERE user_id = ? AND status = "active"', [id]);
      console.log(`✅ Assinaturas desativadas: ${result.affectedRows || 0} registro(s)`);
    } else {
      console.log(`📝 Buscando plano: ${plan}`);
      let [planRows] = await pool.query('SELECT id, name FROM plans WHERE LOWER(name) = LOWER(?) LIMIT 1', [plan]);
      if (!planRows || planRows.length === 0) {
        const planNameCapitalized = plan.charAt(0).toUpperCase() + plan.slice(1);
        [planRows] = await pool.query('SELECT id, name FROM plans WHERE LOWER(name) = LOWER(?) LIMIT 1', [planNameCapitalized]);
      }
      if (!planRows || planRows.length === 0) {
        [planRows] = await pool.query('SELECT id, name FROM plans WHERE LOWER(name) LIKE LOWER(?) LIMIT 1', [`%${plan}%`]);
      }
      
      let planId = null;
      if (planRows && planRows.length > 0) {
        planId = planRows[0].id;
        console.log(`📝 Plano encontrado: ${planRows[0].name} (ID: ${planId})`);
      } else {
        let [fallbackPlan] = await pool.query('SELECT id, name FROM plans WHERE stories_enabled = 1 LIMIT 1');
        if (fallbackPlan && fallbackPlan.length > 0) {
          planId = fallbackPlan[0].id;
          console.log(`📝 Usando plano fallback: ${fallbackPlan[0].name} (ID: ${planId})`);
        }
      }
      
      if (!planId) {
        return res.status(500).json({ success: false, error: 'Erro ao gerenciar plano de assinatura' });
      }
      
      const [existingSub] = await pool.query('SELECT id FROM subscriptions WHERE user_id = ? AND status = "active"', [id]);
      if (existingSub && existingSub.length > 0) {
        await pool.query('UPDATE subscriptions SET plan_id = ?, expires_at = DATE_ADD(NOW(), INTERVAL 30 DAY), updated_at = NOW() WHERE user_id = ? AND status = "active"', [planId, id]);
        console.log(`✅ Assinatura ATUALIZADA para o plano ${plan} (ID: ${planId})`);
      } else {
        await pool.query('INSERT INTO subscriptions (id, user_id, plan_id, status, started_at, expires_at, auto_renew, created_at) VALUES (UUID(), ?, ?, "active", NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 1, NOW())', [id, planId]);
        console.log(`✅ Nova assinatura CRIADA para o plano ${plan} (ID: ${planId})`);
      }
    }
    
    console.log(`✅ Plano do usuário ${user.email} atualizado para ${plan.toUpperCase()}`);
    const [updatedUser] = await pool.query('SELECT id, email, plan, plan_expires_at FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: `Plano atualizado para ${plan.toUpperCase()}`, user: updatedUser[0] });
    
  } catch (error) {
    console.error('❌ [ADMIN] Erro ao atualizar plano:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PATCH - ATIVAR/DESATIVAR USUÁRIO ====================
router.patch('/:id/toggle', adminAuth, async (req, res) => {
  console.log(`🔄 [ADMIN] Toggle usuário ID: ${req.params.id}`);
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id, email, user_type, role, is_active FROM users WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    const user = rows[0];
    if (user.role === 'super_admin') {
      const newStatus = !user.is_active;
      if (!newStatus) return res.status(403).json({ success: false, message: '❌ O Super Admin NUNCA pode ser desativado!' });
    }
    const newStatus = !user.is_active;
    await pool.query('UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?', [newStatus ? 1 : 0, id]);
    await pool.query('UPDATE profiles SET is_visible = ?, updated_at = NOW() WHERE user_id = ?', [newStatus ? 1 : 0, id]);
    console.log(`✅ Usuário ${user.email} agora está ${newStatus ? 'ATIVO' : 'INATIVO'}`);
    const [updatedUser] = await pool.query('SELECT id, email, is_active FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: `Usuário ${newStatus ? 'ativado' : 'desativado'} com sucesso`, user: updatedUser[0] });
  } catch (error) {
    console.error('❌ [ADMIN] Erro no PATCH toggle:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PATCH - VERIFICAR USUÁRIO ====================
router.patch('/:id/verify', adminAuth, async (req, res) => {
  console.log(`✅ [ADMIN] Verificar usuário ID: ${req.params.id}`);
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT id, email, user_type, is_verified FROM users WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    const user = rows[0];
    const newStatus = !user.is_verified;
    await pool.query('UPDATE users SET is_verified = ?, updated_at = NOW() WHERE id = ?', [newStatus ? 1 : 0, id]);
    await pool.query('UPDATE profiles SET is_verified = ?, updated_at = NOW() WHERE user_id = ?', [newStatus ? 1 : 0, id]);
    console.log(`✅ Usuário ${user.email} agora está ${newStatus ? 'VERIFICADO' : 'NÃO VERIFICADO'}`);
    res.json({ success: true, message: `Usuário ${newStatus ? 'verificado' : 'desverificado'} com sucesso`, user: { id: user.id, email: user.email, is_verified: newStatus } });
  } catch (error) {
    console.error('❌ [ADMIN] Erro no PATCH verify:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== DELETE - DELETAR USUÁRIO ====================
router.delete('/:id', adminAuth, async (req, res) => {
  console.log(`🗑️ [ADMIN] Deletando usuário ID: ${req.params.id}`);
  try {
    const { id } = req.params;
    const adminId = req.user?.id;
    const [rows] = await pool.query('SELECT id, email, user_type, role FROM users WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    const user = rows[0];
    if (user.role === 'super_admin') return res.status(403).json({ success: false, message: '❌ O Super Admin NUNCA pode ser deletado!' });
    if (id === adminId) return res.status(403).json({ success: false, message: '❌ Você não pode deletar seu próprio usuário!' });
    await pool.query('DELETE FROM profiles WHERE user_id = ?', [id]);
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    console.log(`✅ Usuário deletado com sucesso: ${user.email}`);
    res.json({ success: true, message: 'Usuário deletado com sucesso', deletedUser: { id: user.id, email: user.email } });
  } catch (error) {
    console.error('❌ [ADMIN] Erro no DELETE:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== GET - VERIFICAR SE É SUPER ADMIN ====================
router.get('/check-super-admin', adminAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const [rows] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) return res.status(404).json({ success: false, error: 'Usuário não encontrado' });
    res.json({ success: true, isSuperAdmin: rows[0].role === 'super_admin' });
  } catch (error) {
    console.error('❌ Erro ao verificar super admin:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;