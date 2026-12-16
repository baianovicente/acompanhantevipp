const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { query } = require('../config/database');

console.log('✅ [FAVORITES ROUTE] Carregando rotas de favoritos...');

// ============================================================
// 🔧 FUNÇÃO PARA VERIFICAR SE A COLUNA EXISTE
// ============================================================
async function columnExists() {
  try {
    const result = await query(`
      SELECT COUNT(*) as total 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = 'acompanhantevip' 
      AND TABLE_NAME = 'profiles' 
      AND COLUMN_NAME = 'favorites_count'
    `);
    return result[0]?.total > 0;
  } catch (err) {
    console.log('⚠️ [FAVORITES] Erro ao verificar coluna:', err.message);
    return false;
  }
}

// ============================================================
// 🔧 FUNÇÃO PARA ATUALIZAR CONTAGEM DE FAVORITOS
// ============================================================
async function updateFavoritesCount(profileId, operation) {
  try {
    // Verificar se a coluna existe
    const exists = await columnExists();
    
    if (!exists) {
      console.log('⚠️ [FAVORITES] Coluna favorites_count não existe, ignorando...');
      return;
    }
    
    console.log(`📊 [FAVORITES] Atualizando contagem - Perfil: ${profileId}, Operação: ${operation}`);
    
    if (operation === 'add') {
      await query(
        'UPDATE profiles SET favorites_count = COALESCE(favorites_count, 0) + 1 WHERE id = ?',
        [profileId]
      );
      console.log(`✅ [FAVORITES] +1 favorito para perfil ${profileId}`);
    } else if (operation === 'remove') {
      await query(
        'UPDATE profiles SET favorites_count = GREATEST(COALESCE(favorites_count, 0) - 1, 0) WHERE id = ?',
        [profileId]
      );
      console.log(`✅ [FAVORITES] -1 favorito para perfil ${profileId}`);
    }
  } catch (err) {
    console.log(`⚠️ [FAVORITES] Erro ao atualizar contagem: ${err.message}`);
  }
}

// ============================================================
// 📋 LISTAR FAVORITOS
// ============================================================
router.get('/list', auth, async (req, res) => {
  try {
    const userId = req.userId || req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não autenticado'
      });
    }
    
    console.log(`📋 [FAVORITES] Buscando favoritos do usuário ${userId}`);
    
    const favorites = await query(`
      SELECT 
        f.id,
        f.profile_id,
        f.created_at,
        p.display_name,
        p.category,
        p.age,
        p.city,
        p.state,
        p.avatar,
        p.cover_photo,
        p.rate_min,
        p.rate_max,
        p.is_verified,
        p.is_highlight,
        p.is_available,
        p.photos,
        p.whatsapp,
        p.favorites_count
      FROM favorites f
      LEFT JOIN profiles p ON p.id = f.profile_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `, [userId]);
    
    console.log(`✅ ${favorites.length} favoritos encontrados`);
    
    res.json({
      success: true,
      favorites: favorites
    });
    
  } catch (error) {
    console.error('❌ Erro ao listar favoritos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao listar favoritos',
      details: error.message
    });
  }
});

// ============================================================
// ➕ ADICIONAR FAVORITO
// ============================================================
router.post('/add', auth, async (req, res) => {
  try {
    const userId = req.userId || req.user?.id;
    const { profileId } = req.body;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não autenticado'
      });
    }
    
    if (!profileId) {
      return res.status(400).json({
        success: false,
        error: 'ID do perfil é obrigatório'
      });
    }
    
    const existing = await query(
      'SELECT id FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profileId]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Perfil já está nos favoritos'
      });
    }
    
    const profile = await query(
      'SELECT id FROM profiles WHERE id = ?',
      [profileId]
    );
    
    if (profile.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }
    
    await query(
      'INSERT INTO favorites (id, user_id, profile_id, created_at) VALUES (UUID(), ?, ?, NOW())',
      [userId, profileId]
    );
    
    await updateFavoritesCount(profileId, 'add');
    
    const countResult = await query(
      'SELECT favorites_count FROM profiles WHERE id = ?',
      [profileId]
    );
    
    console.log(`✅ Perfil ${profileId} adicionado aos favoritos do usuário ${userId}`);
    
    res.json({
      success: true,
      message: 'Perfil adicionado aos favoritos',
      favorites_count: countResult[0]?.favorites_count || 0
    });
    
  } catch (error) {
    console.error('❌ Erro ao adicionar favorito:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao adicionar favorito',
      details: error.message
    });
  }
});

// ============================================================
// ❌ REMOVER FAVORITO
// ============================================================
router.post('/remove', auth, async (req, res) => {
  try {
    const userId = req.userId || req.user?.id;
    const { profileId } = req.body;
    
    console.log(`🗑️ [FAVORITES] Removendo - User: ${userId}, Profile: ${profileId}`);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não autenticado'
      });
    }
    
    if (!profileId) {
      return res.status(400).json({
        success: false,
        error: 'ID do perfil é obrigatório'
      });
    }
    
    const existing = await query(
      'SELECT id FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profileId]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Favorito não encontrado'
      });
    }
    
    await query(
      'DELETE FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profileId]
    );
    
    await updateFavoritesCount(profileId, 'remove');
    
    const countResult = await query(
      'SELECT favorites_count FROM profiles WHERE id = ?',
      [profileId]
    );
    
    console.log(`✅ Perfil ${profileId} removido dos favoritos`);
    
    res.json({
      success: true,
      message: 'Perfil removido dos favoritos',
      favorites_count: countResult[0]?.favorites_count || 0
    });
    
  } catch (error) {
    console.error('❌ Erro ao remover favorito:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao remover favorito',
      details: error.message
    });
  }
});

// ============================================================
// 🔍 VERIFICAR SE É FAVORITO
// ============================================================
router.get('/check/:profileId', auth, async (req, res) => {
  try {
    const userId = req.userId || req.user?.id;
    const { profileId } = req.params;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não autenticado'
      });
    }
    
    const [result, countResult] = await Promise.all([
      query('SELECT id FROM favorites WHERE user_id = ? AND profile_id = ?', [userId, profileId]),
      query('SELECT favorites_count FROM profiles WHERE id = ?', [profileId])
    ]);
    
    res.json({
      success: true,
      isFavorite: result.length > 0,
      favorites_count: countResult[0]?.favorites_count || 0
    });
    
  } catch (error) {
    console.error('❌ Erro ao verificar favorito:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao verificar favorito',
      details: error.message
    });
  }
});

// ============================================================
// 📊 CONTAR FAVORITOS DE UM PERFIL
// ============================================================
router.get('/count/:profileId', async (req, res) => {
  try {
    const { profileId } = req.params;
    
    const [countResult, favoritesCount] = await Promise.all([
      query('SELECT COUNT(*) as count FROM favorites WHERE profile_id = ?', [profileId]),
      query('SELECT favorites_count FROM profiles WHERE id = ?', [profileId])
    ]);
    
    res.json({
      success: true,
      count: countResult[0]?.count || 0,
      favorites_count: favoritesCount[0]?.favorites_count || 0
    });
    
  } catch (error) {
    console.error('❌ Erro ao contar favoritos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao contar favoritos',
      details: error.message
    });
  }
});

// ============================================================
// 🔄 ALTERNAR FAVORITO (TOGGLE)
// ============================================================
router.post('/toggle', auth, async (req, res) => {
  try {
    const userId = req.userId || req.user?.id;
    const { profileId } = req.body;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Usuário não autenticado'
      });
    }
    
    if (!profileId) {
      return res.status(400).json({
        success: false,
        error: 'ID do perfil é obrigatório'
      });
    }
    
    const existing = await query(
      'SELECT id FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profileId]
    );
    
    let isFavorite = false;
    
    if (existing.length > 0) {
      await query(
        'DELETE FROM favorites WHERE user_id = ? AND profile_id = ?',
        [userId, profileId]
      );
      await updateFavoritesCount(profileId, 'remove');
      isFavorite = false;
    } else {
      await query(
        'INSERT INTO favorites (id, user_id, profile_id, created_at) VALUES (UUID(), ?, ?, NOW())',
        [userId, profileId]
      );
      await updateFavoritesCount(profileId, 'add');
      isFavorite = true;
    }
    
    const countResult = await query(
      'SELECT favorites_count FROM profiles WHERE id = ?',
      [profileId]
    );
    
    res.json({
      success: true,
      isFavorite: isFavorite,
      favorites_count: countResult[0]?.favorites_count || 0
    });
    
  } catch (error) {
    console.error('❌ Erro ao alternar favorito:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao alternar favorito',
      details: error.message
    });
  }
});

module.exports = router;