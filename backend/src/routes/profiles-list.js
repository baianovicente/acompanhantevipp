const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

const BASE_URL = process.env.BASE_URL || 'https://acompanhantevipp.com';

function cleanImageUrl(url) {
  if (!url) return null;
  let cleanUrl = String(url).trim();
  cleanUrl = cleanUrl.replace(/^(https?:\/\/)+/, '');
  if (cleanUrl.includes('https//')) cleanUrl = cleanUrl.replace(/https\/\//g, 'https://');
  if (cleanUrl.includes('http//')) cleanUrl = cleanUrl.replace(/http\/\//g, 'http://');
  if (cleanUrl.includes('https:/') && !cleanUrl.includes('https://')) cleanUrl = cleanUrl.replace(/https:\//g, 'https://');
  if (cleanUrl.includes('http:/') && !cleanUrl.includes('http://')) cleanUrl = cleanUrl.replace(/http:\//g, 'http://');
  cleanUrl = cleanUrl.replace(/https:\/\//g, 'https://');
  cleanUrl = cleanUrl.replace(/http:\/\//g, 'http://');
  cleanUrl = cleanUrl.replace(/https:\/\/https:\/\//g, 'https://');
  cleanUrl = cleanUrl.replace(/http:\/\/http:\/\//g, 'http://');
  if (cleanUrl.startsWith('//')) cleanUrl = `https:${cleanUrl}`;
  if (cleanUrl.startsWith('/') && !cleanUrl.startsWith('//')) cleanUrl = `${BASE_URL}${cleanUrl}`;
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    const cleanPath = cleanUrl.replace(/^\//, '');
    cleanUrl = `${BASE_URL}/${cleanPath}`;
  }
  return cleanUrl;
}

console.log('📋 [PROFILES-LIST] Carregando rotas de listagem...');

// ============================================================
// 🔍 LISTAR ACOMPANHANTES - SÓ user_type = 'acompanhante'
// ============================================================
router.get('/', async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    const { category, city, search, sort, minPrice, maxPrice, page = 1, limit = 50 } = req.query;
    console.log('🔍 Buscando acompanhantes:', { category, city, search, sort });
    
    // 🔥 CORREÇÃO: SÓ ACOMPANHANTES
    let whereClause = `p.is_visible = 1 AND u.user_type = 'acompanhante' AND u.is_active = 1`;
    const params = [];
    
    if (category && category !== 'all' && category !== 'undefined') {
      whereClause += ` AND p.category = ?`;
      params.push(category);
    }
    
    if (city) {
      whereClause += ` AND p.city LIKE ?`;
      params.push(`%${city}%`);
    }
    
    if (search) {
      whereClause += ` AND p.display_name LIKE ?`;
      params.push(`%${search}%`);
    }
    
    if (minPrice) {
      whereClause += ` AND p.rate_min >= ?`;
      params.push(parseFloat(minPrice));
    }
    
    if (maxPrice) {
      whereClause += ` AND p.rate_max <= ?`;
      params.push(parseFloat(maxPrice));
    }
    
    let orderClause = 'ORDER BY p.created_at DESC';
    if (sort === 'price_low') orderClause = 'ORDER BY p.rate_min ASC, p.created_at DESC';
    else if (sort === 'price_high') orderClause = 'ORDER BY p.rate_max DESC, p.created_at DESC';
    else if (sort === 'recent') orderClause = 'ORDER BY p.created_at DESC';
    else if (sort === 'highlight') orderClause = 'ORDER BY p.is_highlight DESC, p.created_at DESC';
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const rows = await query(`
      SELECT 
        p.id, 
        p.display_name, 
        p.category,
        p.age,
        p.avatar,
        p.photos,
        p.cover_photo,
        p.description,
        p.city,
        p.state,
        p.whatsapp,
        p.rate_min,
        p.rate_max,
        p.is_verified,
        p.is_highlight,
        p.is_available,
        p.is_visible,
        p.banner_image,
        p.banner_active,
        p.created_at,
        u.email,
        u.user_type,
        u.plan as user_plan
      FROM profiles p
      INNER JOIN users u ON p.user_id = u.id
      WHERE ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    // Contar total
    const [countResult] = await query(`
      SELECT COUNT(*) as total
      FROM profiles p
      INNER JOIN users u ON p.user_id = u.id
      WHERE ${whereClause}
    `, params);
    
    const total = countResult?.total || 0;
    
    const formattedProfiles = [];
    for (const profile of rows) {
      const photosRows = await query(`
        SELECT photo_url, is_cover 
        FROM album_photos 
        WHERE profile_id = ? 
        ORDER BY is_cover DESC, order_index ASC, created_at ASC
      `, [profile.id]);
      
      let photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
      photoUrls = photoUrls.filter(url => url !== null && url !== '');
      
      let avatar = null;
      if (profile.cover_photo) avatar = cleanImageUrl(profile.cover_photo);
      if (!avatar && photoUrls.length > 0) avatar = photoUrls[0];
      if (!avatar) avatar = cleanImageUrl(profile.avatar);
      avatar = avatar || '/images/avatars/default-avatar.svg';
      
      formattedProfiles.push({
        id: profile.id,
        display_name: profile.display_name || 'Acompanhante',
        category: profile.category || 'mulher',
        age: profile.age || 25,
        avatar: avatar,
        photos: photoUrls,
        cover_photo: cleanImageUrl(profile.cover_photo),
        description: profile.description || '',
        city: profile.city || 'São Paulo',
        state: profile.state || 'SP',
        whatsapp: profile.whatsapp || '',
        rate_min: parseFloat(profile.rate_min) || 0,
        rate_max: parseFloat(profile.rate_max) || 0,
        is_verified: profile.is_verified || false,
        is_highlight: profile.is_highlight || false,
        is_available: profile.is_available || false,
        is_visible: profile.is_visible !== false,
        banner_image: cleanImageUrl(profile.banner_image),
        banner_active: profile.banner_active || false,
        created_at: profile.created_at,
        plan: profile.user_plan || 'free'
      });
    }
    
    console.log(`✅ ${formattedProfiles.length} acompanhantes encontrados (total: ${total})`);
    
    res.json({
      success: true,
      profiles: formattedProfiles,
      total: total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
      category: category || 'all'
    });
    
  } catch (error) {
    console.error('❌ Erro ao buscar acompanhantes:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

console.log('✅ [PROFILES-LIST] Rotas de listagem carregadas!');

module.exports = router;
