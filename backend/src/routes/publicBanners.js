const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

console.log('✅ [PUBLIC BANNERS] Carregando rotas...');

// ============================================================
// ✅ ROTA PÚBLICA - Buscar banners contratados (customizados)
// ============================================================
router.get('/contracted', async (req, res) => {
  try {
    const { category } = req.query;
    
    console.log(`🔍 Buscando banners contratados${category ? ` para categoria: ${category}` : ''}`);
    
    // ✅ CORRIGIDO: Removido is_custom da query (coluna pode não existir)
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

// ============================================================
// ROTA PÚBLICA - Buscar banners promocionais (INDEPENDENTES DOS PERFIS)
// ============================================================
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    
    console.log(`📥 [PUBLIC BANNERS] Buscando banners promocionais${category ? ' da categoria ' + category : ''}`);
    
    // ✅ QUERY CORRETA - sem is_custom
    let sql = `
      SELECT 
        id,
        title,
        image_url,
        link_url,
        target,
        order_index as \`order\`,
        is_active,
        visible,
        start_date,
        end_date,
        created_at,
        category
      FROM promotional_banners
      WHERE is_active = 1 AND visible = 1
      AND (start_date IS NULL OR start_date <= NOW())
      AND (end_date IS NULL OR end_date >= NOW())
    `;
    
    const params = [];
    
    // ✅ FILTRAR POR CATEGORIA
    if (category && category !== 'undefined' && category !== 'all') {
      sql += ` AND (category = ? OR category = 'all')`;
      params.push(category);
    }
    
    sql += ` ORDER BY order_index ASC, created_at DESC LIMIT 10`;
    
    console.log('📝 SQL:', sql);
    console.log('📝 Params:', params);
    
    const rows = await query(sql, params);
    
    console.log(`📊 ${rows.length} banners promocionais ativos e visíveis encontrados`);
    
    // ✅ FORMATAR OS DADOS PARA O FRONTEND
    const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';
    
    const banners = rows.map(row => {
      // Garantir que a imagem tem URL completa
      let imageUrl = row.image_url || '/images/banners/default-banner.jpg';
      if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/')) {
        imageUrl = `${baseUrl}${imageUrl}`;
      } else if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `${baseUrl}${imageUrl}`;
      }
      
      return {
        id: row.id,
        title: row.title || 'Banner Promocional',
        image_url: imageUrl,
        link_url: row.link_url || null,
        target: row.target || '_blank',
        order: row.order || 0,
        is_active: row.is_active === 1,
        visible: row.visible === 1,
        start_date: row.start_date,
        end_date: row.end_date,
        category: row.category || 'all'
      };
    });
    
    console.log(`📸 ${banners.length} banners retornados`);
    
    res.json({
      success: true,
      banners: banners,
      total: banners.length
    });
    
  } catch (error) {
    console.error('❌ Erro ao buscar banners promocionais:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao buscar banners',
      details: error.message
    });
  }
});

// ============================================================
// ROTA PARA BUSCAR BANNERS POR CATEGORIA
// ============================================================
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    console.log(`📥 [PUBLIC BANNERS] Buscando banners da categoria: ${category}`);
    
    // ✅ QUERY CORRETA - sem is_custom
    const sql = `
      SELECT 
        id,
        title,
        image_url,
        link_url,
        target,
        order_index as \`order\`,
        is_active,
        visible,
        start_date,
        end_date,
        created_at,
        category
      FROM promotional_banners
      WHERE is_active = 1 AND visible = 1
      AND (start_date IS NULL OR start_date <= NOW())
      AND (end_date IS NULL OR end_date >= NOW())
      AND (category = ? OR category = 'all')
      ORDER BY order_index ASC, created_at DESC
      LIMIT 10
    `;
    
    const rows = await query(sql, [category]);
    
    const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';
    
    const banners = rows.map(row => {
      let imageUrl = row.image_url || '/images/banners/default-banner.jpg';
      if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/')) {
        imageUrl = `${baseUrl}${imageUrl}`;
      } else if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `${baseUrl}${imageUrl}`;
      }
      
      return {
        id: row.id,
        title: row.title || 'Banner Promocional',
        image_url: imageUrl,
        link_url: row.link_url || null,
        target: row.target || '_blank',
        order: row.order || 0,
        is_active: row.is_active === 1,
        visible: row.visible === 1,
        start_date: row.start_date,
        end_date: row.end_date,
        category: row.category || 'all'
      };
    });
    
    res.json({
      success: true,
      banners: banners,
      total: banners.length,
      category: category
    });
    
  } catch (error) {
    console.error('❌ Erro ao buscar banners por categoria:', error);
    res.status(500).json({
      success: false,
      error: 'Erro ao buscar banners',
      details: error.message
    });
  }
});

module.exports = router;