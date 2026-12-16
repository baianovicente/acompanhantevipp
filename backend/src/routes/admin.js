const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'acompanhantevip_super_secret_jwt_key_2024';

// ============================================================
// MIDDLEWARE - Admin Auth
// ============================================================
const isAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ success: false, error: 'Token não fornecido' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, error: 'Token inválido' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userType = decoded.userType || decoded.user_type || decoded.role;
    
    if (userType !== 'admin') {
      return res.status(403).json({ success: false, error: 'Acesso negado - Admin apenas' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Token inválido' });
  }
};

// ============================================================
// MIDDLEWARE - User Auth
// ============================================================
const userAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ success: false, error: 'Token não fornecido' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, error: 'Token inválido' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Token inválido' });
  }
};

// ============================================================
// HELPERS
// ============================================================

const findUserById = async (userId) => {
  try {
    if (!userId) return null;
    const result = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('❌ findUserById error:', error);
    return null;
  }
};

const findProfileById = async (profileId) => {
  try {
    if (!profileId) return null;
    const result = await pool.query('SELECT * FROM profiles WHERE id = ?', [profileId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('❌ findProfileById error:', error);
    return null;
  }
};

const findProfileOne = async (where) => {
  try {
    if (!where) return null;
    let sql = 'SELECT * FROM profiles';
    const conditions = [];
    const params = [];
    
    if (where.user_id) {
      conditions.push('user_id = ?');
      params.push(where.user_id);
    }
    if (where.display_name) {
      conditions.push('display_name = ?');
      params.push(where.display_name);
    }
    if (where.category) {
      conditions.push('category = ?');
      params.push(where.category);
    }
    
    if (conditions.length === 0) return null;
    
    sql += ` WHERE ${conditions.join(' AND ')} LIMIT 1`;
    const result = await pool.query(sql, params);
    return result.rows[0] || null;
  } catch (error) {
    console.error('❌ findProfileOne error:', error);
    return null;
  }
};

const findProfilesAll = async (where = {}) => {
  try {
    let sql = 'SELECT * FROM profiles';
    const conditions = [];
    const params = [];
    
    if (where.banner_contracted !== undefined) {
      conditions.push('banner_contracted = ?');
      params.push(where.banner_contracted ? 1 : 0);
    }
    if (where.banner_active !== undefined) {
      conditions.push('banner_active = ?');
      params.push(where.banner_active ? 1 : 0);
    }
    if (where.banner_end_date) {
      conditions.push('banner_end_date < ?');
      params.push(where.banner_end_date);
    }
    
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    
    sql += ' ORDER BY created_at DESC';
    const result = await pool.query(sql, params);
    return result.rows || [];
  } catch (error) {
    console.error('❌ findProfilesAll error:', error);
    return [];
  }
};

const countProfiles = async (where = {}) => {
  try {
    let sql = 'SELECT COUNT(*) as total FROM profiles';
    const conditions = [];
    const params = [];
    
    if (where.banner_contract_requested !== undefined) {
      conditions.push('banner_contract_requested = ?');
      params.push(where.banner_contract_requested ? 1 : 0);
    }
    if (where.banner_active !== undefined) {
      conditions.push('banner_active = ?');
      params.push(where.banner_active ? 1 : 0);
    }
    
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    
    const result = await pool.query(sql, params);
    return parseInt(result.rows[0]?.total) || 0;
  } catch (error) {
    console.error('❌ countProfiles error:', error);
    return 0;
  }
};

const createProfile = async (data) => {
  try {
    const result = await pool.query(`
      INSERT INTO profiles (
        id, user_id, display_name, category, whatsapp,
        description, city, state, is_verified, is_visible,
        is_available, rate_min, rate_max, created_at, updated_at
      ) VALUES (
        UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
      )
    `, [
      data.user_id || null,
      data.display_name || 'Perfil sem nome',
      data.category || 'mulher',
      data.whatsapp || '',
      data.description || '',
      data.city || 'Não informado',
      data.state || 'SP',
      data.is_verified ? 1 : 0,
      data.is_visible !== undefined ? data.is_visible : 1,
      data.is_available ? 1 : 0,
      data.rate_min || 0,
      data.rate_max || 0
    ]);
    
    const profile = await findProfileById(result.rows[0].id);
    return profile;
  } catch (error) {
    console.error('❌ createProfile error:', error);
    throw error;
  }
};

const updateProfile = async (profileId, data) => {
  try {
    const fields = [];
    const params = [];

    const fieldMap = {
      display_name: data.display_name,
      whatsapp: data.whatsapp,
      banner_image: data.banner_image,
      banner_active: data.banner_active !== undefined ? (data.banner_active ? 1 : 0) : undefined,
      banner_contracted: data.banner_contracted !== undefined ? (data.banner_contracted ? 1 : 0) : undefined,
      banner_paid: data.banner_paid !== undefined ? (data.banner_paid ? 1 : 0) : undefined,
      banner_start_date: data.banner_start_date,
      banner_end_date: data.banner_end_date,
      banner_price: data.banner_price,
      is_highlight: data.is_highlight !== undefined ? (data.is_highlight ? 1 : 0) : undefined,
      banner_visible: data.banner_visible !== undefined ? (data.banner_visible ? 1 : 0) : undefined,
      banner_waiting_position: data.banner_waiting_position,
      banner_waiting_since: data.banner_waiting_since,
      description: data.description,
      category: data.category,
      cover_photo: data.cover_photo,
      is_verified: data.is_verified !== undefined ? (data.is_verified ? 1 : 0) : undefined,
      is_visible: data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : undefined,
      is_available: data.is_available !== undefined ? (data.is_available ? 1 : 0) : undefined
    };

    for (const [key, val] of Object.entries(fieldMap)) {
      if (val !== undefined && val !== null) {
        fields.push(`${key} = ?`);
        params.push(val);
      }
    }

    if (fields.length === 0) return { success: true };

    fields.push('updated_at = NOW()');
    params.push(profileId);

    const sql = `UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`;
    await pool.query(sql, params);
    return { success: true };
  } catch (error) {
    console.error('❌ updateProfile error:', error);
    throw error;
  }
};

const queryDB = async (sql, params = []) => {
  try {
    const result = await pool.query(sql, params);
    return result.rows;
  } catch (error) {
    console.error('❌ Erro no queryDB:', error);
    throw error;
  }
};

const formatBanner = function(p, baseUrl) {
  return {
    id: p.id,
    display_name: p.display_name,
    category: p.category || 'mulher',
    whatsapp: p.whatsapp,
    image: p.banner_image ? (p.banner_image.startsWith('http') ? p.banner_image : baseUrl + p.banner_image) : null,
    city: p.city || 'São Paulo',
    state: p.state || 'SP',
    description: p.description || (p.city || 'São Paulo') + ', ' + (p.state || 'SP'),
    active: p.banner_active !== false,
    isVerified: p.is_verified || false,
    isHighlight: p.is_highlight || false,
    rating: p.rating || 0,
    endDate: p.banner_end_date,
    banner_visible: p.banner_visible !== undefined ? p.banner_visible : true,
    banner_active: p.banner_active,
    banner_contracted: p.banner_contracted,
    banner_paid: p.banner_paid,
    banner_price: p.banner_price,
    banner_start_date: p.banner_start_date,
    banner_end_date: p.banner_end_date
  };
};

const buildWhereClause = function(baseCondition, category) {
  var where = baseCondition;
  var params = [];
  if (category && category !== 'all' && category !== 'undefined') {
    where += ' AND LOWER(category) = LOWER(?)';
    params.push(category);
  }
  return { where: where, params: params };
};

// ============================================================
// CONFIGURAÇÃO DE UPLOAD
// ============================================================
const bannerStorage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/banners');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, 'banner-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const bannerUpload = multer({
  storage: bannerStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Apenas imagens são permitidas'));
  }
});

const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';

// ============================================================
// ROTAS PÚBLICAS
// ============================================================
router.get('/banners/public', async function(req, res) {
  try {
    const { category } = req.query;
    console.log('📸 Buscando banners públicos...', { category });

    var sql = `
      SELECT id, display_name, category, whatsapp, banner_image, city, state, 
             banner_end_date, is_verified, is_highlight, rating, banner_visible, description
      FROM profiles 
      WHERE banner_active = true AND banner_contracted = true AND banner_paid = true 
        AND banner_visible = true AND banner_image IS NOT NULL
        AND (banner_end_date IS NULL OR banner_end_date >= NOW())
    `;
    
    var params = [];
    if (category && category !== 'all' && category !== 'undefined') {
      sql += ' AND LOWER(category) = LOWER(?)';
      params.push(category);
    }
    
    sql += ' ORDER BY CASE WHEN is_verified = true THEN 0 ELSE 1 END, rating DESC, banner_start_date DESC LIMIT 10';
    
    var profiles = await queryDB(sql, params);
    var banners = profiles.map(function(p) { return formatBanner(p, baseUrl); });
    
    console.log('📸 ' + banners.length + ' banners visíveis encontrados');
    res.json({ success: true, banners: banners, total: banners.length, category: category || 'all' });
    
  } catch (error) {
    console.error('❌ Erro ao listar banners públicos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ROTA COMBINADA - Banners de usuários + Promocionais
// ============================================================
router.get('/banners/all/public', async function(req, res) {
  try {
    const { category } = req.query;
    var now = new Date();

    var promoResult = await pool.query(`
      SELECT id, title, image, link, target, position
      FROM promotional_banners 
      WHERE active = true 
        AND (start_date IS NULL OR start_date <= NOW())
        AND (end_date IS NULL OR end_date >= NOW())
      ORDER BY position ASC, created_at DESC
    `);

    var sql = `
      SELECT id, display_name, category, whatsapp, banner_image, city, state, 
             banner_end_date, is_verified, is_highlight, rating, banner_visible, description
      FROM profiles 
      WHERE banner_active = true AND banner_contracted = true AND banner_paid = true 
        AND banner_visible = true AND banner_image IS NOT NULL
        AND (banner_end_date IS NULL OR banner_end_date >= NOW())
    `;
    
    var params = [];
    if (category && category !== 'all' && category !== 'undefined') {
      sql += ' AND LOWER(category) = LOWER(?)';
      params.push(category);
    }
    
    sql += ' ORDER BY CASE WHEN is_highlight = true THEN 0 ELSE 1 END, banner_start_date DESC LIMIT 10';
    
    var userBanners = await queryDB(sql, params);

    var formattedPromotional = promoResult.rows.map(function(b) {
      return {
        id: b.id,
        type: 'promotional',
        title: b.title,
        image: b.image,
        link: b.link,
        target: b.target || '_blank',
        position: b.position || 0
      };
    });

    var formattedUserBanners = userBanners.map(function(p) { return formatBanner(p, baseUrl); });

    var allBanners = formattedPromotional.concat(formattedUserBanners);

    console.log('📸 ' + allBanners.length + ' banners encontrados (' + formattedPromotional.length + ' promocionais, ' + formattedUserBanners.length + ' usuários)');

    res.json({
      success: true,
      banners: allBanners,
      total: allBanners.length,
      promotional_count: formattedPromotional.length,
      user_count: formattedUserBanners.length,
      category: category || 'all'
    });

  } catch (error) {
    console.error('❌ Erro ao buscar todos os banners:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ROTAS DE ADMIN - BANNERS
// ============================================================
router.get('/banners', isAdmin, async function(req, res) {
  try {
    const { category } = req.query;
    console.log('🔍 Buscando banners contratados...', { category });
    
    var result = buildWhereClause('banner_contracted = true', category);
    var where = result.where;
    var params = result.params;
    
    var sql = `
      SELECT id, display_name, category, whatsapp, banner_start_date, banner_end_date, 
             banner_image, banner_price, banner_active, banner_paid, banner_visible,
             is_verified, is_highlight, rating, city, state, description
      FROM profiles WHERE ` + where + ` ORDER BY created_at DESC
    `;
    
    var profiles = await queryDB(sql, params);
    res.json({ success: true, banners: profiles, total: profiles.length, category: category || 'all' });
    
  } catch (error) {
    console.error('❌ Erro ao listar banners:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/banners/contracted', isAdmin, async function(req, res) {
  try {
    const { category } = req.query;
    console.log('🔍 Buscando banners contratados...', { category });
    
    var sql = `
      SELECT 
        id, display_name, category, whatsapp, 
        banner_start_date, banner_end_date, banner_image, 
        banner_price, banner_active, banner_paid, banner_visible,
        is_verified, is_highlight, rating, 
        city, state, description
      FROM profiles 
      WHERE banner_contracted = true
    `;
    
    var params = [];
    
    if (category && category !== 'all' && category !== 'undefined') {
      sql += ' AND LOWER(category) = LOWER(?)';
      params.push(category);
    }
    
    sql += ' ORDER BY CASE WHEN banner_active = true THEN 0 ELSE 1 END, created_at DESC';
    
    console.log('🔍 SQL:', sql);
    console.log('📦 Parâmetros:', params);
    
    var result = await pool.query(sql, params);
    
    console.log('✅ ' + result.rows.length + ' banners contratados encontrados');
    
    var banners = result.rows.map(function(p) { return formatBanner(p, baseUrl); });
    
    res.json({ 
      success: true, 
      banners: banners, 
      total: banners.length, 
      category: category || 'all' 
    });
    
  } catch (error) {
    console.error('❌ Erro ao listar banners contratados:', error);
    console.error('❌ Stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.patch('/banners/:id/visibility', isAdmin, async function(req, res) {
  try {
    const { id } = req.params;
    const { visible } = req.body;

    console.log('👁️ [BACKEND] Alterando visibilidade do banner: ' + id);
    console.log('👁️ [BACKEND] Novo valor: ' + (visible ? 'VISÍVEL' : 'OCULTO'));

    if (visible === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: 'Campo "visible" é obrigatório' 
      });
    }

    console.log('🔍 [BACKEND] Executando UPDATE direto...');
    
    var result = await pool.query(
      'UPDATE profiles SET banner_visible = ?, updated_at = NOW() WHERE id = ? RETURNING id, display_name, banner_visible',
      [visible, id]
    );

    console.log('📊 [BACKEND] Resultado do UPDATE:', result.rows);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }

    var profile = result.rows[0];
    console.log('✅ [BACKEND] Banner ' + profile.display_name + ' atualizado: banner_visible = ' + profile.banner_visible);

    res.json({
      success: true,
      message: visible ? 'Banner visível no carrossel' : 'Banner oculto no carrossel',
      data: {
        id: profile.id,
        display_name: profile.display_name,
        banner_visible: profile.banner_visible
      }
    });

  } catch (error) {
    console.error('❌ [BACKEND] Erro ao alterar visibilidade:', error);
    console.error('❌ [BACKEND] Stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

router.post('/upload-banner', isAdmin, bannerUpload.single('banner'), async function(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem enviada' });
    var bannerUrl = '/uploads/banners/' + req.file.filename;
    console.log('📸 Banner salvo:', bannerUrl);
    res.json({ success: true, url: bannerUrl, message: 'Banner enviado com sucesso' });
  } catch (error) {
    console.error('❌ Erro no upload:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// CRUD DE BANNERS
// ============================================================
router.patch('/banners/:id/activate', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    var days = req.body.days || 30;
    
    var profile = await findProfileById(id);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    var now = new Date();
    var endDate = new Date(now);
    endDate.setDate(endDate.getDate() + days);
    
    await updateProfile(id, {
      banner_active: true,
      banner_start_date: now,
      banner_end_date: endDate,
      is_highlight: true,
      banner_contracted: true,
      banner_paid: true,
      banner_visible: true
    });
    
    res.json({ 
      success: true, 
      message: 'Banner ativado por ' + days + ' dias', 
      startDate: now, 
      endDate: endDate 
    });
  } catch (error) {
    console.error('❌ Erro ao ativar banner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/banners/:id/deactivate', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    
    var profile = await findProfileById(id);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    await updateProfile(id, {
      banner_active: false,
      is_highlight: false
    });
    
    res.json({ success: true, message: 'Banner desativado' });
  } catch (error) {
    console.error('❌ Erro ao desativar banner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/banners/:id', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    
    var profile = await findProfileById(id);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    await updateProfile(id, {
      banner_active: false,
      banner_contracted: false,
      banner_paid: false,
      banner_start_date: null,
      banner_end_date: null,
      banner_image: null,
      is_highlight: false,
      banner_visible: false
    });
    
    res.json({ success: true, message: 'Banner removido' });
  } catch (error) {
    console.error('❌ Erro ao remover banner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/banners/create', isAdmin, async function(req, res) {
  try {
    var body = req.body;
    var userId = body.userId;
    var profileName = body.profileName;
    var category = body.category;
    var whatsapp = body.whatsapp;
    var image = body.image;
    var description = body.description;
    var days = body.days || 30;
    var price = body.price || 200;

    console.log('📝 [CREATE BANNER] Dados recebidos:', { 
      userId: userId, 
      profileName: profileName, 
      category: category, 
      hasImage: !!image 
    });

    var validCategories = ['mulher', 'homem', 'casal', 'trans'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }

    var profile = null;

    if (userId) {
      console.log('🔍 [CREATE BANNER] Buscando usuário com ID: ' + userId);
      
      var user = await findUserById(userId);
      if (!user) {
        return res.status(404).json({ 
          error: 'Usuário não encontrado com o ID fornecido' 
        });
      }

      console.log('✅ [CREATE BANNER] Usuário encontrado: ' + user.email);

      profile = await findProfileOne({ user_id: userId });

      if (profile) {
        console.log('✅ [CREATE BANNER] Perfil encontrado: ' + profile.display_name);
      } else {
        console.log('⚠️ [CREATE BANNER] Perfil não encontrado, criando um novo...');
        
        profile = await createProfile({
          user_id: userId,
          display_name: profileName || 'Perfil sem nome',
          category: category || 'mulher',
          whatsapp: whatsapp || '',
          description: description || '',
          city: 'Não informado',
          state: 'SP',
          is_verified: false,
          is_visible: true,
          is_available: false,
          rate_min: 0,
          rate_max: 0
        });
        
        console.log('✅ [CREATE BANNER] Perfil criado: ' + profile.id);
      }
    } else {
      console.log('🔍 [CREATE BANNER] Sem userId, buscando por nome: ' + profileName);
      
      profile = await findProfileOne({ display_name: profileName, category: category });

      if (!profile) {
        console.log('🆕 [CREATE BANNER] Criando novo perfil: ' + profileName);
        profile = await createProfile({
          display_name: profileName,
          category: category,
          whatsapp: whatsapp,
          description: description || '',
          is_verified: false,
          is_visible: true,
          is_available: false,
          rate_min: 0,
          rate_max: 0,
          city: 'Não informado',
          state: 'SP'
        });
      } else {
        console.log('✅ [CREATE BANNER] Perfil encontrado: ' + profile.display_name);
      }
    }

    var now = new Date();
    var endDate = new Date(now);
    endDate.setDate(endDate.getDate() + days);

    await updateProfile(profile.id, {
      banner_image: image || profile.banner_image,
      banner_active: true,
      banner_contracted: true,
      banner_paid: true,
      banner_start_date: now,
      banner_end_date: endDate,
      banner_price: price,
      is_highlight: true,
      whatsapp: whatsapp || profile.whatsapp,
      description: description || profile.description,
      banner_visible: true,
      category: category || profile.category
    });

    console.log('✅ [CREATE BANNER] Banner atualizado para: ' + profile.display_name);

    res.json({
      success: true,
      message: 'Banner criado/atualizado para ' + profile.display_name + ' por ' + days + ' dias',
      profile: {
        id: profile.id,
        display_name: profile.display_name,
        category: profile.category,
        banner_image: profile.banner_image,
        banner_active: profile.banner_active,
        banner_end_date: profile.banner_end_date,
        banner_visible: profile.banner_visible,
        user_id: profile.user_id
      }
    });

  } catch (error) {
    console.error('❌ Erro ao criar banner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/banners/:id', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    var body = req.body;
    var profileName = body.profileName;
    var whatsapp = body.whatsapp;
    var image = body.image;
    var description = body.description;
    var days = body.days;
    var price = body.price;
    var category = body.category;
    
    var profile = await findProfileById(id);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    var now = new Date();
    var endDate = new Date(now);
    endDate.setDate(endDate.getDate() + (days || 30));
    
    await updateProfile(id, {
      display_name: profileName || profile.display_name,
      whatsapp: whatsapp || profile.whatsapp,
      banner_image: image || profile.banner_image,
      description: description || profile.description,
      banner_end_date: endDate,
      banner_price: price || profile.banner_price,
      category: category || profile.category
    });
    
    res.json({ success: true, message: 'Banner atualizado', profile: profile });
  } catch (error) {
    console.error('❌ Erro ao atualizar banner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/check-expired', isAdmin, async function(req, res) {
  try {
    var now = new Date();
    var expiredProfiles = await findProfilesAll({ 
      banner_active: true,
      banner_end_date: now
    });
    
    var expiredCount = 0;
    for (var i = 0; i < expiredProfiles.length; i++) {
      var profile = expiredProfiles[i];
      if (profile.banner_end_date && new Date(profile.banner_end_date) < now) {
        await updateProfile(profile.id, { 
          banner_active: false, 
          is_highlight: false 
        });
        expiredCount++;
      }
    }
    
    res.json({ 
      success: true, 
      expired: expiredCount, 
      message: expiredCount + ' banners desativados' 
    });
  } catch (error) {
    console.error('❌ Erro ao verificar expirados:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// FILA DE ESPERA
// ============================================================
router.get('/banners/all', isAdmin, async function(req, res) {
  try {
    var allProfiles = await findProfilesAll({ banner_contracted: true });
    
    var now = new Date();
    var active = [];
    var waiting = [];
    
    for (var i = 0; i < allProfiles.length; i++) {
      var p = allProfiles[i];
      var isExpired = p.banner_end_date && new Date(p.banner_end_date) < now;
      var data = {
        id: p.id,
        profileId: p.id,
        profileName: p.display_name,
        whatsapp: p.whatsapp,
        active: p.banner_active || false,
        startDate: p.banner_start_date,
        endDate: p.banner_end_date,
        image: p.banner_image || '',
        price: p.banner_price || 200,
        contracted: p.banner_contracted || false,
        paid: p.banner_paid || false,
        expired: isExpired || false,
        waitingPosition: p.banner_waiting_position || 0,
        waitingSince: p.banner_waiting_since,
        description: (p.city || 'São Paulo') + ', ' + (p.state || 'SP'),
        banner_visible: p.banner_visible !== undefined ? p.banner_visible : true
      };
      
      if (p.banner_active && !isExpired) active.push(data);
      else if (p.banner_contract_requested) waiting.push(data);
    }
    
    active.sort(function(a, b) { return new Date(a.startDate) - new Date(b.startDate); });
    waiting.sort(function(a, b) { return (a.waitingPosition || 0) - (b.waitingPosition || 0); });
    
    res.json({ active: active, waiting: waiting });
  } catch (error) {
    console.error('❌ Erro ao listar banners:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/banners/waiting/:profileId', isAdmin, async function(req, res) {
  try {
    var profileId = req.params.profileId;
    var profile = await findProfileById(profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    var waitingCount = await countProfiles({ 
      banner_contract_requested: true,
      banner_active: false 
    });
    
    await updateProfile(profileId, {
      banner_contract_requested: true,
      banner_waiting_position: waitingCount + 1,
      banner_waiting_since: new Date(),
      banner_contracted: true
    });
    
    res.json({ 
      success: true, 
      message: 'Adicionado à lista de espera', 
      position: waitingCount + 1 
    });
  } catch (error) {
    console.error('❌ Erro ao adicionar à espera:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/banners/waiting/:profileId', isAdmin, async function(req, res) {
  try {
    var profileId = req.params.profileId;
    var profile = await findProfileById(profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado' });
    }
    
    await updateProfile(profileId, {
      banner_contract_requested: false,
      banner_waiting_position: 0,
      banner_waiting_since: null,
      banner_contracted: false
    });
    
    res.json({ success: true, message: 'Removido da lista de espera' });
  } catch (error) {
    console.error('❌ Erro ao remover da espera:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// MÍDIA
// ============================================================
router.get('/media', isAdmin, async function(req, res) {
  try {
    var tableCheck = await pool.query(`
      SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'media')
    `);
    
    if (!tableCheck.rows[0].exists) {
      return res.json({ success: true, media: [] });
    }
    
    var result = await pool.query(`
      SELECT id, url, type, created_at
      FROM media 
      ORDER BY created_at DESC
    `);
    
    res.json({ success: true, media: result.rows });
  } catch (error) {
    console.error('❌ Erro em /media:', error);
    res.json({ success: true, media: [] });
  }
});

router.patch('/media/:id/approve', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    
    var result = await pool.query(
      'UPDATE media SET status = "approved", approved_at = NOW() WHERE id = ? RETURNING id, status',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Mídia não encontrada' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Mídia aprovada',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao aprovar mídia:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

router.patch('/media/:id/reject', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    
    var result = await pool.query(
      'UPDATE media SET status = "rejected" WHERE id = ? RETURNING id, status',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Mídia não encontrada' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Mídia rejeitada',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao rejeitar mídia:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================================
// ROTAS DE PERFIL (para todos os usuários)
// ============================================================
router.get('/profile', userAuth, async function(req, res) {
  try {
    var userId = req.user.id;
    console.log('👤 [PROFILE] Buscando perfil do usuário ' + userId);
    
    var result = await pool.query(`
      SELECT p.id, p.display_name, p.cover_photo, p.city, p.state, 
             p.is_verified, p.category, p.age, p.phone, p.description
      FROM profiles p
      WHERE p.user_id = ?
    `, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }
    
    res.json({
      success: true,
      profile: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao buscar perfil:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.patch('/profile/cover', userAuth, async function(req, res) {
  try {
    var photoUrl = req.body.photoUrl;
    var userId = req.user.id;
    
    console.log('📸 [PROFILE] Atualizando capa do usuário ' + userId);
    
    if (!photoUrl) {
      return res.status(400).json({
        success: false,
        error: 'URL da foto é obrigatória'
      });
    }
    
    var profileResult = await pool.query(
      'SELECT id FROM profiles WHERE user_id = ?',
      [userId]
    );
    
    if (profileResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Perfil não encontrado'
      });
    }
    
    var profileId = profileResult.rows[0].id;
    
    var result = await pool.query(
      'UPDATE profiles SET cover_photo = ?, updated_at = NOW() WHERE id = ? RETURNING id, display_name, cover_photo',
      [photoUrl, profileId]
    );
    
    console.log('✅ [PROFILE] Capa atualizada para: ' + result.rows[0].cover_photo);
    
    res.json({
      success: true,
      message: 'Capa atualizada com sucesso',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [PROFILE] Erro ao atualizar capa:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================
// ROTAS DE PERFIL (apenas admin)
// ============================================================
router.get('/admin/profile', isAdmin, async function(req, res) {
  try {
    var result = await pool.query(`
      SELECT id, display_name, cover_photo, city, state, is_verified
      FROM profiles
      WHERE user_id = ?
    `, [req.user.id]);
    
    res.json({ success: true, profile: result.rows[0] || null });
  } catch (error) {
    console.error('❌ Erro em /admin/profile:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/admin/profile/cover', isAdmin, async function(req, res) {
  try {
    var photoUrl = req.body.photoUrl;
    if (!photoUrl) {
      return res.status(400).json({ success: false, error: 'URL da foto é obrigatória' });
    }
    
    await pool.query(
      'UPDATE profiles SET cover_photo = ?, updated_at = NOW() WHERE user_id = ?',
      [photoUrl, req.user.id]
    );
    
    res.json({ success: true, message: 'Capa atualizada', coverPhoto: photoUrl });
  } catch (error) {
    console.error('❌ Erro em /admin/profile/cover:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ROTAS DE BANNERS PROMOCIONAIS
// ============================================================
router.get('/promotional-banners', isAdmin, async function(req, res) {
  try {
    var result = await pool.query(`
      SELECT * FROM promotional_banners 
      ORDER BY position ASC, created_at DESC
    `);
    res.json({ success: true, banners: result.rows });
  } catch (error) {
    console.error('❌ Erro ao listar banners promocionais:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/promotional-banners/:id', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    var result = await pool.query('SELECT * FROM promotional_banners WHERE id = ?', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }
    
    res.json({ success: true, banner: result.rows[0] });
  } catch (error) {
    console.error('❌ Erro ao buscar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/promotional-banners', isAdmin, async function(req, res) {
  try {
    var body = req.body;
    var title = body.title;
    var image = body.image;
    var link = body.link;
    var target = body.target;
    var position = body.position;
    var active = body.active;
    var start_date = body.start_date;
    var end_date = body.end_date;

    if (!title || !image) {
      return res.status(400).json({ 
        success: false, 
        error: 'Título e imagem são obrigatórios' 
      });
    }

    var result = await pool.query(`
      INSERT INTO promotional_banners 
      (id, title, image, link, target, position, active, start_date, end_date, created_at) 
      VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `, [
      title,
      image,
      link || null,
      target || '_blank',
      position || 0,
      active !== undefined ? active : true,
      start_date || null,
      end_date || null
    ]);

    res.status(201).json({
      success: true,
      message: 'Banner promocional criado com sucesso!',
      banner: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao criar banner promocional:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/promotional-banners/:id', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    var body = req.body;
    var title = body.title;
    var image = body.image;
    var link = body.link;
    var target = body.target;
    var position = body.position;
    var active = body.active;
    var start_date = body.start_date;
    var end_date = body.end_date;

    var checkResult = await pool.query('SELECT * FROM promotional_banners WHERE id = ?', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    var result = await pool.query(`
      UPDATE promotional_banners 
      SET title = COALESCE(?, title),
          image = COALESCE(?, image),
          link = ?,
          target = COALESCE(?, target),
          position = COALESCE(?, position),
          active = COALESCE(?, active),
          start_date = ?,
          end_date = ?,
          updated_at = NOW()
      WHERE id = ?
    `, [
      title,
      image,
      link !== undefined ? link : null,
      target || '_blank',
      position !== undefined ? position : 0,
      active !== undefined ? active : true,
      start_date !== undefined ? start_date : null,
      end_date !== undefined ? end_date : null,
      id
    ]);

    res.json({
      success: true,
      message: 'Banner promocional atualizado com sucesso!',
      banner: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/promotional-banners/:id', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;

    var checkResult = await pool.query('SELECT * FROM promotional_banners WHERE id = ?', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    await pool.query('DELETE FROM promotional_banners WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Banner promocional removido com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro ao remover banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/promotional-banners/:id/toggle', isAdmin, async function(req, res) {
  try {
    var id = req.params.id;
    var active = req.body.active;

    var checkResult = await pool.query('SELECT * FROM promotional_banners WHERE id = ?', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    var newActive = active !== undefined ? active : !checkResult.rows[0].active;

    var result = await pool.query(`
      UPDATE promotional_banners 
      SET active = ?, updated_at = NOW() 
      WHERE id = ? 
      RETURNING *
    `, [newActive, id]);

    res.json({
      success: true,
      message: 'Banner ' + (result.rows[0].active ? 'ativado' : 'desativado') + ' com sucesso!',
      banner: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erro ao alternar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/promotional-banners/public", async function(req, res) {
  try {
    var now = new Date();
    var result = await pool.query(`
      SELECT id, title, image, link, target
      FROM promotional_banners 
      WHERE active = true 
        AND (start_date IS NULL OR start_date <= NOW())
        AND (end_date IS NULL OR end_date >= NOW())
      ORDER BY position ASC, created_at DESC
    `);
    res.json({ success: true, banners: result.rows });
  } catch (error) {
    console.error("❌ Erro ao buscar banners públicos:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// LOGO HOME
// ============================================================
router.get('/logo', isAdmin, async function(req, res) {
  try {
    var result = await pool.query(`
      SELECT \`key\`, \`value\` FROM config WHERE \`key\` = 'logo'
    `);
    res.json({ success: true, logo: result.rows[0]?.value || null });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/logo', isAdmin, async function(req, res) {
  try {
    var logoUrl = req.body.logoUrl;
    await pool.query(`
      INSERT INTO config (\`key\`, \`value\`) VALUES (?, ?)
      ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`), updated_at = NOW()
    `, ['logo', logoUrl]);
    res.json({ success: true, message: 'Logo atualizado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// PLANOS - ADMIN
// ============================================================
router.get('/plans', isAdmin, async function(req, res) {
  try {
    console.log('📋 [ADMIN PLANS] Buscando planos...');
    
    var result = await pool.query(`
      SELECT \`key\`, \`value\` FROM config WHERE \`key\` LIKE 'plan_%'
    `);
    
    if (result.rows.length === 0) {
      var defaultPlans = [
        { id: 'basic', name: 'Básico', price: '0', features: { photos: 5, whatsapp: false, verified: false, banner: false }, isActive: true },
        { id: 'essential', name: 'Essencial', price: '49.90', features: { photos: 15, whatsapp: true, verified: false, banner: false }, isActive: true },
        { id: 'premium', name: 'Premium', price: '99.90', features: { photos: 50, whatsapp: true, verified: true, banner: true }, isActive: true },
        { id: 'vip', name: 'VIP', price: '199.90', features: { photos: 999, whatsapp: true, verified: true, banner: true }, isActive: true }
      ];
      
      for (var i = 0; i < defaultPlans.length; i++) {
        var plan = defaultPlans[i];
        await pool.query(
          'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          ['plan_' + plan.id + '_name', JSON.stringify(plan.name)]
        );
        await pool.query(
          'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          ['plan_' + plan.id + '_price', JSON.stringify(plan.price)]
        );
        await pool.query(
          'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          ['plan_' + plan.id + '_features', JSON.stringify(plan.features)]
        );
        await pool.query(
          'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          ['plan_' + plan.id + '_isActive', JSON.stringify(plan.isActive)]
        );
      }
      
      var newResult = await pool.query(`
        SELECT \`key\`, \`value\` FROM config WHERE \`key\` LIKE 'plan_%'
      `);
      
      var plansMap = {};
      for (var j = 0; j < newResult.rows.length; j++) {
        var row = newResult.rows[j];
        var key = row.key.replace('plan_', '');
        var parts = key.split('_');
        var planId = parts[0];
        var field = parts.slice(1).join('_');
        if (!plansMap[planId]) plansMap[planId] = { id: planId };
        plansMap[planId][field] = row.value;
      }
      
      return res.json({ success: true, plans: Object.values(plansMap) });
    }
    
    var plansMap = {};
    for (var j = 0; j < result.rows.length; j++) {
      var row = result.rows[j];
      var key = row.key.replace('plan_', '');
      var parts = key.split('_');
      var planId = parts[0];
      var field = parts.slice(1).join('_');
      if (!plansMap[planId]) plansMap[planId] = { id: planId };
      plansMap[planId][field] = row.value;
    }
    
    res.json({ success: true, plans: Object.values(plansMap) });
  } catch (error) {
    console.error('❌ Erro em /plans:', error);
    res.status(500).json({ error: error.message });
  }
});

router.put('/plans/:planId', isAdmin, async function(req, res) {
  try {
    var planId = req.params.planId;
    var body = req.body;
    var name = body.name;
    var price = body.price;
    var features = body.features;
    var isActive = body.isActive;
    
    console.log('📝 Atualizando plano ' + planId + '...');
    
    var queries = [
      { key: 'plan_' + planId + '_name', value: JSON.stringify(name) },
      { key: 'plan_' + planId + '_price', value: JSON.stringify(String(price)) },
      { key: 'plan_' + planId + '_features', value: JSON.stringify(features) },
      { key: 'plan_' + planId + '_isActive', value: JSON.stringify(String(isActive)) }
    ];
    
    for (var i = 0; i < queries.length; i++) {
      var q = queries[i];
      await pool.query(
        'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`), updated_at = NOW()',
        [q.key, q.value]
      );
    }
    
    console.log('✅ Plano ' + planId + ' atualizado com sucesso!');
    res.json({ success: true, message: 'Plano atualizado com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao atualizar plano:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// ROTA PÚBLICA PARA PLANOS (HOME)
// ============================================================
router.get('/plans/public', async function(req, res) {
  try {
    console.log('📋 [PUBLIC PLANS] Buscando planos para a home...');
    
    var result = await pool.query(`
      SELECT \`key\`, \`value\` FROM config WHERE \`key\` LIKE 'plan_%'
    `);
    
    if (result.rows.length === 0) {
      var defaultPlans = [
        { id: 'basic', name: 'Básico', price: 0, features: { photos: 5, whatsapp: false, verified: false, banner: false }, isActive: true, period: 'mês', description: 'Comece sua jornada' },
        { id: 'essential', name: 'Essencial', price: 49.90, features: { photos: 15, whatsapp: true, verified: false, banner: false }, isActive: true, period: 'mês', description: 'Dê o próximo passo' },
        { id: 'premium', name: 'Premium', price: 99.90, features: { photos: 50, whatsapp: true, verified: true, banner: true }, isActive: true, period: 'mês', description: 'Para se destacar' },
        { id: 'vip', name: 'VIP', price: 199.90, features: { photos: 999, whatsapp: true, verified: true, banner: true }, isActive: true, period: 'mês', description: 'O máximo em visibilidade' }
      ];
      return res.json({ success: true, plans: defaultPlans });
    }
    
    var plansMap = {};
    for (var i = 0; i < result.rows.length; i++) {
      var row = result.rows[i];
      var key = row.key.replace('plan_', '');
      var parts = key.split('_');
      var planId = parts[0];
      var field = parts.slice(1).join('_');
      if (!plansMap[planId]) plansMap[planId] = { id: planId };
      var value = row.value;
      try {
        value = JSON.parse(value);
      } catch (e) {
        // Mantém como string
      }
      plansMap[planId][field] = value;
    }
    
    var plans = Object.values(plansMap).map(function(plan) {
      return {
        id: plan.id,
        name: plan.name || 'Plano',
        price: parseFloat(plan.price) || 0,
        features: plan.features || { photos: 5 },
        isActive: plan.isActive === true || plan.isActive === 'true',
        period: plan.period || 'mês',
        description: plan.description || ''
      };
    });
    
    console.log('✅ [PUBLIC PLANS] ' + plans.length + ' planos encontrados');
    res.json({ success: true, plans: plans });
  } catch (error) {
    console.error('❌ Erro em /plans/public:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// ROTA DE TESTE
// ============================================================
router.get('/test', isAdmin, function(req, res) {
  res.json({ success: true, message: 'Admin route working' });
});

// ============================================================
// ROTA DE MÍDIA (vazia para evitar erro 404)
// ============================================================
router.get('/media', isAdmin, function(req, res) {
  res.json({ success: true, media: [] });
});

module.exports = router;