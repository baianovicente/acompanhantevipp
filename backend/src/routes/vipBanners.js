const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const { pool } = require('../config/database');

// ============================================================
// LISTAR CLIENTES VIP QUE PAGARAM
// ============================================================
router.get('/vip-clients', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.id,
        p.display_name,
        p.whatsapp,
        p.category,
        p.avatar,
        p.is_highlight as is_vip,
        s.status as payment_status
      FROM profiles p
      LEFT JOIN subscriptions s ON p.id = s.profile_id
      WHERE p.is_highlight = true
        AND s.status = 'active'
        AND s.plan_type = 'vip'
      ORDER BY p.display_name
    `);

    console.log(`📊 ${result.rows.length} clientes VIP encontrados`);

    res.json({
      success: true,
      clients: result.rows
    });
  } catch (error) {
    console.error('❌ Erro ao listar clientes VIP:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// LISTAR BANNERS PERSONALIZADOS
// ============================================================
router.get('/custom', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        profile_id,
        profile_name,
        whatsapp,
        category,
        description,
        image,
        is_custom,
        active,
        visible,
        position,
        created_at,
        updated_at
      FROM promotional_banners
      WHERE is_custom = true
      ORDER BY created_at DESC
    `);

    console.log(`📊 ${result.rows.length} banners personalizados encontrados`);

    res.json({
      success: true,
      banners: result.rows
    });
  } catch (error) {
    console.error('❌ Erro ao listar banners personalizados:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// CRIAR BANNER PERSONALIZADO
// ============================================================
router.post('/custom', adminAuth, async (req, res) => {
  try {
    const { profile_id, profile_name, whatsapp, category, description, image, title } = req.body;

    if (!profile_id || !profile_name || !image) {
      return res.status(400).json({
        success: false,
        error: 'Campos obrigatórios: profile_id, profile_name, image'
      });
    }

    // Verificar se já existe um banner para este perfil
    const existing = await pool.query(
      'SELECT id FROM promotional_banners WHERE profile_id = $1 AND is_custom = true',
      [profile_id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Este perfil já possui um banner personalizado'
      });
    }

    const result = await pool.query(
      `INSERT INTO promotional_banners 
       (profile_id, profile_name, whatsapp, category, description, image, is_custom, title, active, visible)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        profile_id, 
        profile_name, 
        whatsapp || '', 
        category || 'mulher', 
        description || '',
        image,
        true,
        profile_name || 'Cliente VIP',
        true,
        true
      ]
    );

    console.log(`✅ Banner personalizado criado para ${profile_name}`);

    res.json({
      success: true,
      message: `Banner personalizado criado para ${profile_name}!`,
      banner: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao criar banner personalizado:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ATUALIZAR BANNER PERSONALIZADO
// ============================================================
router.put('/custom/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { active, visible, position, title, description } = req.body;

    const result = await pool.query(
      `UPDATE promotional_banners 
       SET active = $1, visible = $2, position = $3, title = $4, description = $5, updated_at = NOW()
       WHERE id = $6 AND is_custom = true
       RETURNING *`,
      [active, visible, position, title, description, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner personalizado não encontrado' });
    }

    res.json({
      success: true,
      message: 'Banner personalizado atualizado com sucesso!',
      banner: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar banner personalizado:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// DELETAR BANNER PERSONALIZADO
// ============================================================
router.delete('/custom/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM promotional_banners WHERE id = $1 AND is_custom = true RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner personalizado não encontrado' });
    }

    res.json({
      success: true,
      message: 'Banner personalizado removido com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro ao deletar banner personalizado:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;