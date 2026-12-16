const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const auth = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

console.log('🔴🔴🔴 [INTERACTIONS ROUTE] Carregando rotas de interações...');

// ============================================================
// CONTRATAR (qualquer usuário logado)
// ============================================================
router.post('/contracts', auth, async (req, res) => {
  try {
    const { profile_id, date, duration, message } = req.body;
    const userId = req.user.id;
    
    const [profile] = await pool.query(
      'SELECT id FROM profiles WHERE id = ?',
      [profile_id]
    );
    
    if (profile.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Perfil não encontrado'
      });
    }
    
    const [existing] = await pool.query(
      `SELECT id FROM contracts 
       WHERE profile_id = ? AND date = ? AND status IN ('pending', 'confirmed')`,
      [profile_id, date]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Este horário não está disponível'
      });
    }
    
    const contractId = uuidv4();
    await pool.query(
      `INSERT INTO contracts 
       (id, client_id, profile_id, date, duration, message, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [contractId, userId, profile_id, date, duration || 60, message || null]
    );
    
    res.status(201).json({
      success: true,
      message: 'Solicitação enviada! Aguarde a confirmação.',
      data: { id: contractId }
    });
  } catch (error) {
    console.error('❌ Erro ao criar contrato:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// AVALIAR (qualquer usuário logado)
// ============================================================
router.post('/reviews', auth, async (req, res) => {
  try {
    const { profile_id, rating, comment } = req.body;
    const userId = req.user.id;
    
    const [existing] = await pool.query(
      'SELECT id FROM reviews WHERE profile_id = ? AND reviewer_id = ?',
      [profile_id, userId]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Você já avaliou este perfil'
      });
    }
    
    const reviewId = uuidv4();
    await pool.query(
      `INSERT INTO reviews 
       (id, profile_id, reviewer_id, rating, comment, is_approved, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, 0, NOW(), NOW())`,
      [reviewId, profile_id, userId, rating, comment]
    );
    
    res.status(201).json({
      success: true,
      message: 'Avaliação enviada! Aguarde aprovação.'
    });
  } catch (error) {
    console.error('❌ Erro ao criar avaliação:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// COMENTAR (qualquer usuário logado)
// ============================================================
router.post('/comments', auth, async (req, res) => {
  try {
    const { profile_id, content } = req.body;
    const userId = req.user.id;
    
    if (!content || content.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Comentário deve ter pelo menos 3 caracteres'
      });
    }
    
    const commentId = uuidv4();
    await pool.query(
      `INSERT INTO comments 
       (id, profile_id, user_id, content, is_approved, created_at, updated_at) 
       VALUES (?, ?, ?, ?, 0, NOW(), NOW())`,
      [commentId, profile_id, userId, content]
    );
    
    res.status(201).json({
      success: true,
      message: 'Comentário enviado! Aguarde aprovação.'
    });
  } catch (error) {
    console.error('❌ Erro ao criar comentário:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================================
// FAVORITAR (qualquer usuário logado)
// ============================================================
router.post('/favorites', auth, async (req, res) => {
  try {
    const { profile_id } = req.body;
    const userId = req.user.id;
    
    const [existing] = await pool.query(
      'SELECT id FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profile_id]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Já está nos favoritos'
      });
    }
    
    const favoriteId = uuidv4();
    await pool.query(
      'INSERT INTO favorites (id, user_id, profile_id, created_at) VALUES (?, ?, ?, NOW())',
      [favoriteId, userId, profile_id]
    );
    
    res.status(201).json({
      success: true,
      message: 'Adicionado aos favoritos'
    });
  } catch (error) {
    console.error('❌ Erro ao favoritar:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Remover favorito
router.delete('/favorites/:profileId', auth, async (req, res) => {
  try {
    const { profileId } = req.params;
    const userId = req.user.id;
    
    await pool.query(
      'DELETE FROM favorites WHERE user_id = ? AND profile_id = ?',
      [userId, profileId]
    );
    
    res.json({
      success: true,
      message: 'Removido dos favoritos'
    });
  } catch (error) {
    console.error('❌ Erro ao remover favorito:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Listar favoritos do usuário
router.get('/favorites', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [favorites] = await pool.query(
      `SELECT f.*, p.display_name, p.avatar, p.city, p.state 
       FROM favorites f
       INNER JOIN profiles p ON p.id = f.profile_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );
    
    res.json({
      success: true,
      favorites: favorites
    });
  } catch (error) {
    console.error('❌ Erro ao listar favoritos:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

console.log('✅ [INTERACTIONS ROUTE] Rotas de interações carregadas com sucesso!');

module.exports = router;
