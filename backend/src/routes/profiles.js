const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');

// ✅ USAR VARIÁVEL DE AMBIENTE
const BASE_URL = process.env.BASE_URL || 'https://acompanhantevipp.com';

// ✅ FUNÇÃO PARA LIMPAR URLS
function cleanImageUrl(url) {
  if (!url) return null;
  
  let cleanUrl = String(url).trim();
  
  // REMOVER QUALQUER COISA ANTES DO PROTOCOLO
  cleanUrl = cleanUrl.replace(/^(https?:\/\/)+/, '');
  
  // CORRIGIR https// (SEM DOIS PONTOS)
  if (cleanUrl.includes('https//')) {
    cleanUrl = cleanUrl.replace(/https\/\//g, 'https://');
  }
  if (cleanUrl.includes('http//')) {
    cleanUrl = cleanUrl.replace(/http\/\//g, 'http://');
  }
  
  // CORRIGIR https:/ (APENAS UM PONTO)
  if (cleanUrl.includes('https:/') && !cleanUrl.includes('https://')) {
    cleanUrl = cleanUrl.replace(/https:\//g, 'https://');
  }
  if (cleanUrl.includes('http:/') && !cleanUrl.includes('http://')) {
    cleanUrl = cleanUrl.replace(/http:\//g, 'http://');
  }
  
  // CORRIGIR https:// (GARANTIR QUE ESTÁ CORRETO)
  cleanUrl = cleanUrl.replace(/https:\/\//g, 'https://');
  cleanUrl = cleanUrl.replace(/http:\/\//g, 'http://');
  
  // REMOVER DUPLICAÇÕES
  cleanUrl = cleanUrl.replace(/https:\/\/https:\/\//g, 'https://');
  cleanUrl = cleanUrl.replace(/http:\/\/http:\/\//g, 'http://');
  
  // SE COMEÇAR COM //, ADICIONAR https:
  if (cleanUrl.startsWith('//')) {
    cleanUrl = `https:${cleanUrl}`;
  }
  
  // SE COMEÇAR COM /, ADICIONAR DOMÍNIO
  if (cleanUrl.startsWith('/') && !cleanUrl.startsWith('//')) {
    cleanUrl = `${BASE_URL}${cleanUrl}`;
  }
  
  // SE NÃO TIVER PROTOCOLO, ADICIONAR DOMÍNIO
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    const cleanPath = cleanUrl.replace(/^\//, '');
    cleanUrl = `${BASE_URL}/${cleanPath}`;
  }
  
  return cleanUrl;
}

console.log('🔴🔴🔴 [PROFILES ROUTE] Carregando rotas de perfis...');

// ============================================================
// 🔍 BUSCAR PERFIS POR CATEGORIA - SÓ ACOMPANHANTES
// ============================================================
router.get('/', async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    const { category, city, search, sort, minPrice, maxPrice } = req.query;
    console.log('🔍 Buscando perfis:', { category, city, search, sort });
    
    // 🔥 CORREÇÃO: SÓ ACOMPANHANTES (antes era u.user_type != 'admin')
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
    
    console.log(`🔍 [PROFILES] Query: WHERE ${whereClause} ${orderClause}`);
    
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
      LIMIT 50
    `, params);
    
    console.log(`✅ [PROFILES] ${rows.length} perfis encontrados na query`);
    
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
      if (profile.cover_photo) {
        avatar = cleanImageUrl(profile.cover_photo);
      }
      if (!avatar && photoUrls.length > 0) {
        avatar = photoUrls[0];
      }
      if (!avatar) {
        avatar = cleanImageUrl(profile.avatar);
      }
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
    
    console.log(`✅ ${formattedProfiles.length} perfis formatados`);
    res.json({
      profiles: formattedProfiles,
      total: formattedProfiles.length,
      category: category || 'all'
    });
    
  } catch (error) {
    console.error('❌ Erro ao buscar perfis:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// 👤 BUSCAR PERFIL DO USUÁRIO LOGADO (/my)
// ============================================================
router.get('/my', auth, async (req, res) => {
  try {
    const userId = req.userId;
    console.log(`👤 [PROFILE] Buscando perfil do usuário ${userId}`);
    
    const rows = await query(`
      SELECT 
        p.id, p.display_name, p.category, p.age, p.avatar, p.photos, p.cover_photo,
        p.description, p.city, p.state, p.whatsapp, p.rate_min, p.rate_max,
        p.is_verified, p.is_highlight, p.is_available, p.is_visible,
        p.banner_image, p.banner_active,
        p.created_at, p.updated_at,
        u.id as user_id, u.email, u.user_type, u.plan as user_plan
      FROM profiles p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
    `, [userId]);
    
    if (rows.length === 0) {
      console.log(`❌ [PROFILE] Nenhum perfil encontrado para usuário ${userId}`);
      return res.status(404).json({ 
        success: false, 
        error: 'Perfil não encontrado' 
      });
    }
    
    const profile = rows[0];
    
    const photosRows = await query(`
      SELECT photo_url, is_cover 
      FROM album_photos 
      WHERE profile_id = ? 
      ORDER BY is_cover DESC, order_index ASC, created_at ASC
    `, [profile.id]);
    
    let photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
    photoUrls = photoUrls.filter(url => url !== null && url !== '');
    
    let avatar = null;
    if (profile.cover_photo) {
      avatar = cleanImageUrl(profile.cover_photo);
    }
    if (!avatar && photoUrls.length > 0) {
      avatar = photoUrls[0];
    }
    if (!avatar) {
      avatar = cleanImageUrl(profile.avatar);
    }
    avatar = avatar || '/images/avatars/default-avatar.svg';
    
    const formattedProfile = {
      id: profile.id,
      user_id: profile.user_id,
      email: profile.email,
      user_type: profile.user_type,
      plan: profile.user_plan || 'free',
      display_name: profile.display_name || 'Sem nome',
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
      updated_at: profile.updated_at
    };
    
    console.log(`✅ [PROFILE] Perfil de ${formattedProfile.display_name} encontrado`);
    
    res.json({
      success: true,
      profile: formattedProfile
    });
    
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao buscar perfil do usuário:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 👤 BUSCAR PERFIL DO USUÁRIO LOGADO (/me) - ALIAS
// ============================================================
router.get('/me', auth, async (req, res) => {
  console.log('🔄 [PROFILE] Redirecionando /me para /my');
  try {
    const userId = req.userId;
    console.log(`👤 [PROFILE] Buscando perfil do usuário ${userId} (via /me)`);
    
    const rows = await query(`
      SELECT 
        p.id, p.display_name, p.category, p.age, p.avatar, p.photos, p.cover_photo,
        p.description, p.city, p.state, p.whatsapp, p.rate_min, p.rate_max,
        p.is_verified, p.is_highlight, p.is_available, p.is_visible,
        p.banner_image, p.banner_active,
        p.created_at, p.updated_at,
        u.id as user_id, u.email, u.user_type, u.plan as user_plan
      FROM profiles p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
    `, [userId]);
    
    if (rows.length === 0) {
      console.log(`❌ [PROFILE] Nenhum perfil encontrado para usuário ${userId}`);
      return res.status(404).json({ 
        success: false, 
        error: 'Perfil não encontrado' 
      });
    }
    
    const profile = rows[0];
    
    const photosRows = await query(`
      SELECT photo_url, is_cover 
      FROM album_photos 
      WHERE profile_id = ? 
      ORDER BY is_cover DESC, order_index ASC, created_at ASC
    `, [profile.id]);
    
    let photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
    photoUrls = photoUrls.filter(url => url !== null && url !== '');
    
    let avatar = null;
    if (profile.cover_photo) {
      avatar = cleanImageUrl(profile.cover_photo);
    }
    if (!avatar && photoUrls.length > 0) {
      avatar = photoUrls[0];
    }
    if (!avatar) {
      avatar = cleanImageUrl(profile.avatar);
    }
    avatar = avatar || '/images/avatars/default-avatar.svg';
    
    const formattedProfile = {
      id: profile.id,
      user_id: profile.user_id,
      email: profile.email,
      user_type: profile.user_type,
      plan: profile.user_plan || 'free',
      display_name: profile.display_name || 'Sem nome',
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
      updated_at: profile.updated_at
    };
    
    console.log(`✅ [PROFILE] Perfil de ${formattedProfile.display_name} encontrado (via /me)`);
    
    res.json({
      success: true,
      profile: formattedProfile
    });
    
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao buscar perfil do usuário (via /me):', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 👤 BUSCAR PERFIL POR ID - SÓ ACOMPANHANTES
// ============================================================
router.get('/:id', async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    const { id } = req.params;
    console.log('🔍 Buscando perfil por ID:', id);
    
    // 🔥 CORREÇÃO: SÓ ACOMPANHANTES (antes era u.user_type != 'admin')
    const rows = await query(`
      SELECT 
        p.id, p.display_name, p.category, p.age, p.avatar, p.photos, p.cover_photo,
        p.description, p.city, p.state, p.whatsapp, p.rate_min, p.rate_max,
        p.is_verified, p.is_highlight, p.is_available, p.is_visible,
        p.banner_image, p.banner_active, p.created_at, p.updated_at,
        u.plan as user_plan,
        u.user_type
      FROM profiles p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ? 
        AND p.is_visible = 1 
        AND u.user_type = 'acompanhante'
        AND u.is_active = 1
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    const profile = rows[0];
    
    const photosRows = await query(`
      SELECT photo_url, is_cover 
      FROM album_photos 
      WHERE profile_id = ? 
      ORDER BY is_cover DESC, order_index ASC, created_at ASC
    `, [profile.id]);
    
    let photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
    photoUrls = photoUrls.filter(url => url !== null && url !== '');
    
    let avatar = null;
    if (profile.cover_photo) {
      avatar = cleanImageUrl(profile.cover_photo);
    }
    if (!avatar && photoUrls.length > 0) {
      avatar = photoUrls[0];
    }
    if (!avatar) {
      avatar = cleanImageUrl(profile.avatar);
    }
    avatar = avatar || '/images/avatars/default-avatar.svg';
    
    const formattedProfile = {
      ...profile,
      avatar: avatar,
      photos: photoUrls,
      cover_photo: cleanImageUrl(profile.cover_photo),
      banner_image: cleanImageUrl(profile.banner_image),
      plan: profile.user_plan || 'free'
    };
    
    res.json(formattedProfile);
    
  } catch (error) {
    console.error('❌ Erro ao buscar perfil:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// 📝 ATUALIZAR PERFIL DO USUÁRIO (PUT)
// ============================================================
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;
    
    console.log(`📝 [PROFILE] PUT - Atualizando perfil ${id} para usuário ${userId}`);
    console.log(`📝 [PROFILE] Dados recebidos:`, req.body);
    
    const profileCheck = await query(
      'SELECT id, user_id, display_name FROM profiles WHERE id = ?',
      [id]
    );
    
    if (profileCheck.length === 0) {
      console.log(`❌ [PROFILE] Perfil ${id} não encontrado`);
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }
    
    if (profileCheck[0].user_id !== userId) {
      console.log(`❌ [PROFILE] Usuário ${userId} não tem permissão`);
      return res.status(403).json({
        success: false,
        error: 'Você não tem permissão para editar este perfil'
      });
    }
    
    const {
      display_name,
      age,
      city,
      state,
      description,
      whatsapp,
      rate_min,
      rate_max,
      category,
      is_available,
      is_visible
    } = req.body;
    
    const updates = [];
    const values = [];
    
    if (display_name !== undefined) {
      updates.push(`display_name = ?`);
      values.push(display_name);
    }
    
    if (age !== undefined) {
      const ageNum = parseInt(age);
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) {
        return res.status(400).json({
          success: false,
          error: 'Idade deve estar entre 18 e 120 anos'
        });
      }
      updates.push(`age = ?`);
      values.push(ageNum);
    }
    
    if (city !== undefined) {
      updates.push(`city = ?`);
      values.push(city);
    }
    
    if (state !== undefined) {
      updates.push(`state = ?`);
      values.push(state);
    }
    
    if (description !== undefined) {
      updates.push(`description = ?`);
      values.push(description);
    }
    
    if (whatsapp !== undefined) {
      updates.push(`whatsapp = ?`);
      values.push(whatsapp);
    }
    
    if (rate_min !== undefined) {
      const minRate = parseFloat(rate_min);
      if (rate_max !== undefined && minRate > parseFloat(rate_max)) {
        return res.status(400).json({
          success: false,
          error: 'Valor mínimo não pode ser maior que o valor máximo'
        });
      }
      updates.push(`rate_min = ?`);
      values.push(minRate);
    }
    
    if (rate_max !== undefined) {
      const maxRate = parseFloat(rate_max);
      if (rate_min !== undefined && parseFloat(rate_min) > maxRate) {
        return res.status(400).json({
          success: false,
          error: 'Valor máximo não pode ser menor que o valor mínimo'
        });
      }
      updates.push(`rate_max = ?`);
      values.push(maxRate);
    }
    
    if (category !== undefined) {
      updates.push(`category = ?`);
      values.push(category);
    }
    
    if (is_available !== undefined) {
      updates.push(`is_available = ?`);
      values.push(is_available);
    }
    
    if (is_visible !== undefined) {
      updates.push(`is_visible = ?`);
      values.push(is_visible);
    }
    
    if (updates.length === 0) {
      console.log(`❌ [PROFILE] Nenhum campo para atualizar`);
      return res.status(400).json({
        success: false,
        error: 'Nenhum campo para atualizar'
      });
    }
    
    values.push(id);
    
    const sql = `
      UPDATE profiles 
      SET ${updates.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `;
    
    console.log(`📝 [PROFILE] SQL:`, sql);
    console.log(`📝 [PROFILE] Values:`, values);
    
    await query(sql, values);
    
    const updatedRows = await query(`
      SELECT * FROM profiles WHERE id = ?
    `, [id]);
    
    const profile = updatedRows[0];
    
    console.log(`✅ [PROFILE] Perfil ${profile.display_name} atualizado com sucesso`);
    
    const photosRows = await query(`
      SELECT photo_url, is_cover 
      FROM album_photos 
      WHERE profile_id = ? 
      ORDER BY is_cover DESC, order_index ASC, created_at ASC
    `, [profile.id]);
    
    let photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
    photoUrls = photoUrls.filter(url => url !== null && url !== '');
    
    let avatar = null;
    if (profile.cover_photo) {
      avatar = cleanImageUrl(profile.cover_photo);
    }
    if (!avatar && photoUrls.length > 0) {
      avatar = photoUrls[0];
    }
    if (!avatar) {
      avatar = cleanImageUrl(profile.avatar);
    }
    avatar = avatar || '/images/avatars/default-avatar.svg';
    
    const formattedProfile = {
      ...profile,
      avatar: avatar,
      photos: photoUrls,
      cover_photo: cleanImageUrl(profile.cover_photo),
      banner_image: cleanImageUrl(profile.banner_image)
    };
    
    res.json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      profile: formattedProfile
    });
    
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao atualizar perfil:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 📝 ATUALIZAR PERFIL DO USUÁRIO (PATCH)
// ============================================================
router.patch('/:id', auth, async (req, res) => {
  console.log(`📝 [PROFILE] PATCH - Redirecionando para PUT`);
  try {
    const putHandler = router.put.bind(router);
    return putHandler(req, res);
  } catch (error) {
    console.error('❌ [PROFILE] Erro no PATCH:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 📊 CONTAR PERFIS POR CATEGORIA - SÓ ACOMPANHANTES
// ============================================================
router.get('/categories/count', async (req, res) => {
  try {
    console.log('📊 Contando perfis por categoria...');
    
    // 🔥 CORREÇÃO: SÓ ACOMPANHANTES
    const rows = await query(`
      SELECT 
        p.category,
        COUNT(*) as total,
        SUM(CASE WHEN p.is_highlight = 1 THEN 1 ELSE 0 END) as highlights,
        SUM(CASE WHEN p.is_verified = 1 THEN 1 ELSE 0 END) as verified,
        SUM(CASE WHEN p.is_available = 1 THEN 1 ELSE 0 END) as available
      FROM profiles p
      INNER JOIN users u ON p.user_id = u.id
      WHERE p.is_visible = 1 AND u.user_type = 'acompanhante' AND u.is_active = 1
      GROUP BY p.category
      ORDER BY total DESC
    `);
    
    res.json({
      success: true,
      categories: rows
    });
    
  } catch (error) {
    console.error('❌ Erro ao contar categorias:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// ⭐ BUSCAR PERFIS EM DESTAQUE - SÓ ACOMPANHANTES
// ============================================================
router.get('/highlights', async (req, res) => {
  try {
    const { category } = req.query;
    console.log('⭐ Buscando destaques:', { category });
    
    // 🔥 CORREÇÃO: SÓ ACOMPANHANTES
    let whereClause = `p.is_visible = 1 AND p.is_highlight = 1 AND p.banner_active = 1 AND u.user_type = 'acompanhante' AND u.is_active = 1`;
    const params = [];
    
    if (category && category !== 'all' && category !== 'undefined') {
      whereClause += ` AND p.category = ?`;
      params.push(category);
    }
    
    const rows = await query(`
      SELECT 
        p.id, p.display_name, p.category, p.avatar, p.photos, p.cover_photo,
        p.description, p.city, p.state, p.whatsapp,
        p.is_verified, p.is_highlight, p.is_available,
        p.banner_image, p.banner_active
      FROM profiles p
      INNER JOIN users u ON p.user_id = u.id
      WHERE ${whereClause}
      ORDER BY p.is_verified DESC, p.created_at DESC
      LIMIT 6
    `, params);
    
    const formattedHighlights = [];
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
      if (profile.cover_photo) {
        avatar = cleanImageUrl(profile.cover_photo);
      }
      if (!avatar && photoUrls.length > 0) {
        avatar = photoUrls[0];
      }
      if (!avatar) {
        avatar = cleanImageUrl(profile.avatar);
      }
      avatar = avatar || '/images/avatars/default-avatar.svg';
      
      formattedHighlights.push({
        id: profile.id,
        display_name: profile.display_name || 'Acompanhante',
        category: profile.category || 'mulher',
        avatar: avatar,
        banner_image: cleanImageUrl(profile.banner_image),
        description: profile.description || '',
        city: profile.city || 'São Paulo',
        state: profile.state || 'SP',
        whatsapp: profile.whatsapp || '',
        is_verified: profile.is_verified || false,
        is_highlight: profile.is_highlight || false,
        is_available: profile.is_available || false
      });
    }
    
    res.json({
      highlights: formattedHighlights,
      total: formattedHighlights.length,
      category: category || 'all'
    });
    
  } catch (error) {
    console.error('❌ Erro ao buscar destaques:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// 📸 DEFINIR CAPA DO PERFIL DO USUÁRIO LOGADO
// ============================================================
router.patch('/my/cover', auth, async (req, res) => {
  try {
    const userId = req.userId;
    console.log(`📸 [PROFILE] Definindo capa para o usuário ${userId}`);
    
    const { photoUrl } = req.body;
    if (!photoUrl) {
      return res.status(400).json({
        success: false,
        error: 'URL da foto é obrigatória'
      });
    }
    
    const cleanPhotoUrl = cleanImageUrl(photoUrl);
    
    const profileResult = await query(
      'SELECT id FROM profiles WHERE user_id = ?',
      [userId]
    );
    
    if (profileResult.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }
    
    const profileId = profileResult[0].id;
    
    await query(
      `UPDATE profiles 
       SET cover_photo = ?, updated_at = NOW() 
       WHERE id = ?`,
      [cleanPhotoUrl, profileId]
    );
    
    const updated = await query(
      'SELECT id, display_name, cover_photo FROM profiles WHERE id = ?',
      [profileId]
    );
    
    console.log(`✅ [PROFILE] Capa atualizada para: ${updated[0].cover_photo}`);
    
    res.json({
      success: true,
      message: 'Capa atualizada com sucesso',
      data: updated[0]
    });
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao definir capa:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 🔄 ATUALIZAR STATUS (ONLINE/OFFLINE)
// ============================================================
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;
    const { is_available } = req.body;

    console.log(`🔄 [STATUS] Atualizando status do perfil ${id} para ${is_available}`);

    const profileCheck = await query(
      'SELECT id, user_id FROM profiles WHERE id = ?',
      [id]
    );

    if (profileCheck.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }

    if (profileCheck[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Você não tem permissão para alterar este perfil'
      });
    }

    await query(
      `UPDATE profiles 
       SET is_available = ?, updated_at = NOW()
       WHERE id = ?`,
      [is_available, id]
    );

    const updated = await query(
      'SELECT id, display_name, is_available FROM profiles WHERE id = ?',
      [id]
    );

    console.log(`✅ [STATUS] Perfil ${updated[0].display_name} agora está ${is_available ? 'ONLINE' : 'OFFLINE'}`);

    res.json({
      success: true,
      message: `Perfil ${is_available ? 'online' : 'offline'} com sucesso`,
      profile: updated[0]
    });

  } catch (error) {
    console.error('❌ [STATUS] Erro ao atualizar status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// 📊 BUSCAR DADOS COMPLETOS DO USUÁRIO LOGADO (COM PLANO)
// ============================================================
router.get('/me/complete', auth, async (req, res) => {
  try {
    const userId = req.userId;
    console.log(`📊 [PROFILE] Buscando dados completos do usuário ${userId}`);

    const rows = await query(`
      SELECT 
        u.id,
        u.email,
        u.user_type,
        u.role,
        u.is_active,
        u.is_verified,
        u.plan,
        u.plan_expires_at,
        p.id as profile_id,
        p.display_name,
        p.is_highlight,
        p.is_available,
        p.banner_active,
        p.avatar,
        p.cover_photo,
        p.phone,
        p.whatsapp,
        p.city,
        p.state,
        p.description,
        p.age,
        p.rate_min,
        p.rate_max,
        p.is_verified as profile_verified
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?
    `, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Usuário não encontrado'
      });
    }

    const user = rows[0];
    
    let photoUrls = [];
    if (user.profile_id) {
      const photosRows = await query(`
        SELECT photo_url, is_cover 
        FROM album_photos 
        WHERE profile_id = ? 
        ORDER BY is_cover DESC, order_index ASC, created_at ASC
      `, [user.profile_id]);
      
      photoUrls = photosRows.map(p => cleanImageUrl(p.photo_url));
      photoUrls = photoUrls.filter(url => url !== null && url !== '');
    }
    
    let avatar = null;
    if (user.cover_photo) {
      avatar = cleanImageUrl(user.cover_photo);
    }
    if (!avatar && photoUrls.length > 0) {
      avatar = photoUrls[0];
    }
    if (!avatar) {
      avatar = cleanImageUrl(user.avatar);
    }
    avatar = avatar || '/images/avatars/default-avatar.svg';

    const response = {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        user_type: user.user_type || 'user',
        role: user.role || 'user',
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        plan: user.plan || 'free',
        plan_expires_at: user.plan_expires_at,
        profile: {
          id: user.profile_id,
          display_name: user.display_name || user.email?.split('@')[0] || 'Usuário',
          is_highlight: user.is_highlight === 1,
          is_available: user.is_available === 1,
          banner_active: user.banner_active === 1,
          avatar: avatar,
          photos: photoUrls,
          cover_photo: cleanImageUrl(user.cover_photo),
          phone: user.phone || '',
          whatsapp: user.whatsapp || '',
          city: user.city || '',
          state: user.state || '',
          description: user.description || '',
          age: user.age || 0,
          rate_min: parseFloat(user.rate_min) || 0,
          rate_max: parseFloat(user.rate_max) || 0,
          is_verified: user.profile_verified === 1
        }
      }
    };

    console.log(`✅ [PROFILE] Dados completos de ${response.data.profile.display_name} enviados (Plano: ${response.data.plan})`);
    res.json(response);

  } catch (error) {
    console.error('❌ [PROFILE] Erro ao buscar dados completos:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

console.log('✅ [PROFILES ROUTE] Rotas de perfis carregadas com sucesso!');

module.exports = router;