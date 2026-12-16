const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');

// ============================================================
// 🔍 BUSCAR USUÁRIO POR ID
// ============================================================
router.get('/:id', auth, async (req, res) => {
  try {
    const userId = req.params.id;
    
    console.log('📥 Buscando usuário:', userId);
    
    // 🔧 CORRIGIDO: Busca o usuário com todas as informações necessárias
    const users = await query(
      `SELECT 
        u.id, 
        u.email, 
        u.user_type,
        u.is_active,
        u.is_verified,
        p.id as profile_id,
        p.display_name,
        p.name as profile_name,
        p.avatar,
        p.city,
        p.state,
        p.phone,
        p.category,
        p.age,
        p.rate_min,
        p.rate_max,
        p.is_verified as profile_verified,
        p.is_highlight,
        p.is_visible,
        p.is_available
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?`,
      [userId]
    );
    
    if (users.length === 0) {
      console.log('❌ Usuário não encontrado:', userId);
      return res.status(404).json({ 
        success: false, 
        error: 'Usuário não encontrado' 
      });
    }
    
    const user = users[0];
    
    // ✅ Usa display_name se existir, senão usa profile_name, senão usa email
    const name = user.display_name || user.profile_name || user.email?.split('@')[0] || 'Usuário';
    
    // 🔧 CORRIGIDO: Retorna a resposta com todos os campos
    res.json({
      success: true,
      user: {
        id: user.id,
        name: name,
        email: user.email,
        user_type: user.user_type,
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        avatar: user.avatar || '/images/avatars/default-avatar.svg',
        profile: user.profile_id ? {
          id: user.profile_id,
          display_name: user.display_name || name,
          name: user.profile_name || name,
          category: user.category,
          age: user.age,
          city: user.city,
          state: user.state,
          phone: user.phone,
          rate_min: user.rate_min,
          rate_max: user.rate_max,
          is_verified: user.profile_verified === 1,
          is_highlight: user.is_highlight === 1,
          is_visible: user.is_visible === 1,
          is_available: user.is_available === 1
        } : null
      }
    });
  } catch (error) {
    console.error('❌ Erro ao buscar usuário:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================================
// 🔍 LISTAR TODOS OS USUÁRIOS (APENAS ADMIN)
// ============================================================
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const isAdmin = req.isAdmin;

    console.log('📥 Listando usuários - Admin:', isAdmin);

    if (!isAdmin) {
      return res.status(403).json({ 
        success: false, 
        error: 'Acesso negado. Apenas administradores podem listar todos os usuários.' 
      });
    }

    const users = await query(
      `SELECT 
        u.id, 
        u.email, 
        u.user_type,
        u.is_active,
        u.is_verified,
        u.created_at,
        u.last_login,
        p.id as profile_id,
        p.display_name,
        p.name as profile_name,
        p.avatar,
        p.city,
        p.state,
        p.phone,
        p.category,
        p.age,
        p.rate_min,
        p.rate_max,
        p.is_verified as profile_verified,
        p.is_highlight,
        p.is_visible,
        p.is_available
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      ORDER BY u.created_at DESC`
    );

    const formattedUsers = users.map(user => {
      const name = user.display_name || user.profile_name || user.email?.split('@')[0] || 'Usuário';
      
      return {
        id: user.id,
        name: name,
        email: user.email,
        user_type: user.user_type,
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        created_at: user.created_at,
        last_login: user.last_login,
        avatar: user.avatar || '/images/avatars/default-avatar.svg',
        profile: user.profile_id ? {
          id: user.profile_id,
          display_name: user.display_name || name,
          name: user.profile_name || name,
          category: user.category,
          age: user.age,
          city: user.city,
          state: user.state,
          phone: user.phone,
          rate_min: user.rate_min,
          rate_max: user.rate_max,
          is_verified: user.profile_verified === 1,
          is_highlight: user.is_highlight === 1,
          is_visible: user.is_visible === 1,
          is_available: user.is_available === 1
        } : null
      };
    });

    console.log(`✅ Listando ${formattedUsers.length} usuários`);
    res.json({
      success: true,
      users: formattedUsers
    });
  } catch (error) {
    console.error('❌ Erro ao listar usuários:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================================
// 🔍 BUSCAR USUÁRIO POR EMAIL
// ============================================================
router.get('/email/:email', auth, async (req, res) => {
  try {
    const email = req.params.email;
    console.log('📥 Buscando usuário por email:', email);

    const users = await query(
      `SELECT 
        u.id, 
        u.email, 
        u.user_type,
        u.is_active,
        u.is_verified,
        p.id as profile_id,
        p.display_name,
        p.name as profile_name,
        p.avatar,
        p.city,
        p.state,
        p.phone,
        p.category,
        p.age,
        p.rate_min,
        p.rate_max,
        p.is_verified as profile_verified,
        p.is_highlight,
        p.is_visible,
        p.is_available
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Usuário não encontrado' 
      });
    }

    const user = users[0];
    const name = user.display_name || user.profile_name || user.email?.split('@')[0] || 'Usuário';

    res.json({
      success: true,
      user: {
        id: user.id,
        name: name,
        email: user.email,
        user_type: user.user_type,
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        avatar: user.avatar || '/images/avatars/default-avatar.svg',
        profile: user.profile_id ? {
          id: user.profile_id,
          display_name: user.display_name || name,
          name: user.profile_name || name,
          category: user.category,
          age: user.age,
          city: user.city,
          state: user.state,
          phone: user.phone,
          rate_min: user.rate_min,
          rate_max: user.rate_max,
          is_verified: user.profile_verified === 1,
          is_highlight: user.is_highlight === 1,
          is_visible: user.is_visible === 1,
          is_available: user.is_available === 1
        } : null
      }
    });
  } catch (error) {
    console.error('❌ Erro ao buscar usuário:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;