const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const { query } = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ============================================================
// CONFIGURAÇÃO DE UPLOAD DE IMAGENS DE BANNERS
// ============================================================
const bannerStorage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/banners');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = 'banner-' + uniqueSuffix + path.extname(file.originalname);
    cb(null, filename);
  }
});

const bannerUpload = multer({
  storage: bannerStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens são permitidas'));
    }
  }
});

// ============================================================
// ROTAS PÚBLICAS (SEM AUTENTICAÇÃO)
// ============================================================

// ✅ CORRIGIDO: /contracted - Buscar banners contratados
router.get('/contracted', async (req, res) => {
  try {
    const { category } = req.query;
    
    console.log(`🔍 Buscando banners contratados${category ? ` para categoria: ${category}` : ''}`);
    
    // ✅ CORRIGIDO: Removido is_custom da query (pode não existir)
    let sql = `
      SELECT 
        id,
        title,
        image_url as image,
        link_url as link,
        profile_name as profileName,
        profile_id as profileId,
        category,
        whatsapp,
        description,
        price,
        is_verified as isVerified,
        is_highlight as isHighlight,
        is_active as active,
        visible,
        age,
        city,
        state,
        avatar,
        rate_min as rateMin,
        rate_max as rateMax,
        start_date as startDate,
        end_date as endDate,
        order_index as position,
        created_at as createdAt
      FROM promotional_banners 
      WHERE is_active = 1 AND visible = 1
    `;
    
    const params = [];
    if (category && category !== 'all' && category !== 'undefined') {
      sql += ` AND category = ?`;
      params.push(category);
      console.log(`📌 Filtrando por categoria: ${category}`);
    }
    
    sql += ` ORDER BY order_index ASC, created_at DESC`;
    
    const rows = await query(sql, params);
    
    console.log(`📸 ${rows.length} banners contratados encontrados`);
    
    res.json({
      success: true,
      banners: rows
    });
  } catch (error) {
    console.error('❌ Erro ao buscar banners contratados:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    console.log(`🔍 Buscando banners da categoria: ${category}`);
    
    // ✅ CORRIGIDO: Removido is_custom
    const sql = `
      SELECT 
        id,
        title,
        image_url as image,
        link_url as link,
        profile_name as profileName,
        profile_id as profileId,
        category,
        whatsapp,
        description,
        price,
        is_verified as isVerified,
        is_highlight as isHighlight,
        is_active as active,
        visible,
        age,
        city,
        state,
        avatar,
        rate_min as rateMin,
        rate_max as rateMax,
        start_date as startDate,
        end_date as endDate,
        order_index as position
      FROM promotional_banners 
      WHERE is_active = 1 AND visible = 1
        AND (category = ? OR category = 'all')
      ORDER BY order_index ASC, created_at DESC
    `;
    
    const rows = await query(sql, [category]);
    
    console.log(`📸 ${rows.length} banners encontrados para categoria ${category}`);
    
    res.json({
      success: true,
      banners: rows
    });
  } catch (error) {
    console.error('❌ Erro ao buscar banners por categoria:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ROTAS ADMIN (COM AUTENTICAÇÃO)
// ============================================================

router.post('/upload-banner', adminAuth, bannerUpload.single('banner'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma imagem enviada' });
    }

    const imageUrl = `/uploads/banners/${req.file.filename}`;
    console.log('📸 Banner upload: ', imageUrl);

    res.json({
      success: true,
      url: imageUrl,
      message: 'Imagem enviada com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro no upload:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/upload', adminAuth, bannerUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma imagem enviada' });
    }

    const imageUrl = `/uploads/banners/${req.file.filename}`;
    console.log('📸 Banner upload (fallback): ', imageUrl);

    res.json({
      success: true,
      url: imageUrl,
      message: 'Imagem enviada com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro no upload:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/', adminAuth, async (req, res) => {
  console.log('📊 [ADMIN] ===== INÍCIO LISTAGEM =====');
  
  try {
    // ✅ CORRIGIDO: Removido is_custom
    const rows = await query(`
      SELECT 
        id,
        title,
        image_url as image,
        link_url as link,
        target,
        order_index as position,
        is_active as active,
        visible,
        start_date,
        end_date,
        created_at,
        updated_at,
        category,
        is_verified,
        is_highlight,
        description,
        price,
        whatsapp,
        profile_name,
        profile_id,
        age,
        city,
        state,
        avatar,
        rate_min,
        rate_max
      FROM promotional_banners
      ORDER BY order_index ASC, created_at DESC
    `);
    
    console.log(`📊 [ADMIN] ${rows.length} banners encontrados`);
    
    res.json({
      success: true,
      banners: rows
    });
  } catch (error) {
    console.error('❌ [ADMIN] Erro ao listar banners:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ✅ CRIAR BANNER
// ============================================================
router.post('/', adminAuth, async (req, res) => {
  try {
    const { 
      title, image_url, link_url, target, position, is_active, visible, 
      start_date, end_date, category, isCustom, isVerified, isHighlight,
      description, price, whatsapp, profileName, profileId,
      userId, age, city, state, avatar, rate_min, rate_max
    } = req.body;

    if (!title || !image_url) {
      return res.status(400).json({ 
        success: false, 
        error: 'Título e imagem são obrigatórios' 
      });
    }

    const isCustomBanner = userId ? 1 : (isCustom === true || isCustom === 'true' ? 1 : 0);
    
    let finalProfileId = null;
    
    if (userId) {
      try {
        const profileResult = await query(
          'SELECT id FROM profiles WHERE user_id = ?',
          [userId]
        );
        
        if (profileResult.length > 0) {
          finalProfileId = profileResult[0].id;
          console.log(`✅ Profile encontrado para userId ${userId}: ${finalProfileId}`);
        } else {
          console.log(`⚠️ Nenhum profile encontrado para userId ${userId}`);
        }
      } catch (err) {
        console.error('❌ Erro ao buscar profile:', err);
      }
    } else if (profileId) {
      try {
        const profileCheck = await query(
          'SELECT id FROM profiles WHERE id = ?',
          [profileId]
        );
        if (profileCheck.length > 0) {
          finalProfileId = profileId;
          console.log(`✅ Profile ${finalProfileId} encontrado`);
        }
      } catch (err) {
        console.error('❌ Erro ao verificar profile:', err);
      }
    }
    
    console.log(`📝 Criando banner:`, { 
      title, 
      isCustom: isCustomBanner, 
      userId: userId || 'nenhum',
      profileId: finalProfileId || 'nenhum',
      category 
    });

    // ✅ CORRIGIDO: Removido is_custom da lista de colunas (se não existir)
    await query(
      `INSERT INTO promotional_banners 
       (title, image_url, link_url, target, order_index, is_active, visible, 
        start_date, end_date, category, is_verified, is_highlight,
        description, price, whatsapp, profile_name, profile_id,
        age, city, state, avatar, rate_min, rate_max)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
               ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, 
        image_url, 
        link_url || null, 
        target || '_blank', 
        position || 0, 
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        visible !== undefined ? (visible ? 1 : 0) : 1,
        start_date || null,
        end_date || null,
        category || 'mulher',
        isVerified ? 1 : 0,
        isHighlight ? 1 : 0,
        description || '',
        price || 200,
        whatsapp || '',
        profileName || title,
        finalProfileId,
        isCustomBanner ? age || null : null,
        isCustomBanner ? city || null : null,
        isCustomBanner ? state || null : null,
        isCustomBanner ? avatar || null : null,
        isCustomBanner ? rate_min || null : null,
        isCustomBanner ? rate_max || null : null
      ]
    );

    // Buscar o banner criado
    const newBanner = await query(
      'SELECT * FROM promotional_banners WHERE id = LAST_INSERT_ID()'
    );

    console.log(`✅ Banner criado com sucesso: ${newBanner[0]?.id}`);
    
    res.status(201).json({
      success: true,
      message: 'Banner criado com sucesso!',
      banner: newBanner[0] || null
    });
  } catch (error) {
    console.error('❌ Erro ao criar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ✅ ATUALIZAR BANNER
// ============================================================
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      title, image_url, link_url, target, position, is_active, visible, 
      start_date, end_date, category, isCustom, isVerified, isHighlight,
      description, price, whatsapp, profileName, profileId,
      userId, age, city, state, avatar, rate_min, rate_max
    } = req.body;

    console.log(`📤 [ADMIN] Atualizando banner ${id}:`, { title, category, userId });

    let finalProfileId = null;
    
    if (userId) {
      try {
        const profileResult = await query(
          'SELECT id FROM profiles WHERE user_id = ?',
          [userId]
        );
        if (profileResult.length > 0) {
          finalProfileId = profileResult[0].id;
          console.log(`✅ Profile encontrado para userId ${userId}: ${finalProfileId}`);
        }
      } catch (err) {
        console.error('❌ Erro ao buscar profile:', err);
      }
    } else if (profileId) {
      try {
        const profileCheck = await query(
          'SELECT id FROM profiles WHERE id = ?',
          [profileId]
        );
        if (profileCheck.length > 0) {
          finalProfileId = profileId;
        }
      } catch (err) {
        console.error('❌ Erro ao verificar profile:', err);
      }
    }

    const currentBanner = await query(
      'SELECT * FROM promotional_banners WHERE id = ?',
      [id]
    );

    if (currentBanner.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    // ✅ CORRIGIDO: Removido is_custom do UPDATE
    const values = [
      title || 'Banner',
      image_url || '',
      link_url || '',
      target || '_blank',
      position || 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      visible !== undefined ? (visible ? 1 : 0) : 1,
      start_date || null,
      end_date || null,
      category || 'all',
      isVerified ? 1 : 0,
      isHighlight ? 1 : 0,
      description || '',
      price || 0,
      whatsapp || '',
      profileName || title || 'Banner',
      finalProfileId || null,
      age !== undefined ? age : null,
      city !== undefined ? city : null,
      state !== undefined ? state : null,
      avatar !== undefined ? avatar : null,
      rate_min !== undefined ? rate_min : null,
      rate_max !== undefined ? rate_max : null,
      id
    ];

    // ✅ CORRIGIDO: Removido is_custom do SET
    await query(
      `UPDATE promotional_banners 
       SET title = ?, image_url = ?, link_url = ?, target = ?, order_index = ?, 
           is_active = ?, visible = ?, start_date = ?, end_date = ?, 
           category = ?, is_verified = ?, is_highlight = ?,
           description = ?, price = ?, whatsapp = ?, 
           profile_name = ?, profile_id = ?,
           age = ?, city = ?, state = ?, avatar = ?, 
           rate_min = ?, rate_max = ?, updated_at = NOW()
       WHERE id = ?`,
      values
    );

    const updatedBanner = await query(
      'SELECT * FROM promotional_banners WHERE id = ?',
      [id]
    );

    if (updatedBanner.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    console.log(`✅ [ADMIN] Banner ${id} atualizado com sucesso`);
    res.json({
      success: true,
      message: 'Banner atualizado com sucesso!',
      banner: updatedBanner[0]
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const bannerResult = await query(
      'SELECT image_url FROM promotional_banners WHERE id = ?',
      [id]
    );
    
    if (bannerResult.length > 0 && bannerResult[0].image_url) {
      const imagePath = path.join(__dirname, '../../public', bannerResult[0].image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log('🗑️ Imagem deletada:', imagePath);
      }
    }

    await query(
      'DELETE FROM promotional_banners WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Banner excluído com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro ao excluir banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/:id/toggle', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { field, value } = req.body;

    if (!field || !['is_active', 'visible'].includes(field)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Campo inválido. Use "is_active" ou "visible"' 
      });
    }

    await query(
      `UPDATE promotional_banners 
       SET ${field} = ?, updated_at = NOW()
       WHERE id = ?`,
      [value ? 1 : 0, id]
    );

    const updatedBanner = await query(
      'SELECT * FROM promotional_banners WHERE id = ?',
      [id]
    );

    if (updatedBanner.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    res.json({
      success: true,
      message: `Banner ${field === 'is_active' ? 'ativado/desativado' : 'visível/oculto'} com sucesso!`,
      banner: updatedBanner[0]
    });
  } catch (error) {
    console.error('❌ Erro ao alternar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ CORRIGIDO: /check/:category - Verificar banners por categoria
router.get('/check/:category', adminAuth, async (req, res) => {
  try {
    const { category } = req.params;
    
    // ✅ CORRIGIDO: Removido is_custom da query
    const rows = await query(
      `SELECT id, title, category, is_active, visible, profile_name, profile_id
       FROM promotional_banners 
       WHERE category = ?`,
      [category]
    );
    
    console.log(`🔍 Verificando banners da categoria ${category}:`, rows);
    
    res.json({
      success: true,
      category,
      count: rows.length,
      banners: rows
    });
  } catch (error) {
    console.error('❌ Erro:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;