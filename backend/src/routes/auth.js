const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const JWT_SECRET = process.env.JWT_SECRET || 'acompanhantevip_super_secret_jwt_key_2024';


// ============================================================
// UPLOAD DE FOTOS NO CADASTRO
// ============================================================
const registerStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/photos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const cleanName = (req.body.display_name || req.body.displayName || 'usuario')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_]/g, '_')
      .substring(0, 30);
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${cleanName || 'usuario'}_${timestamp}_${randomId}${ext}`);
  }
});

const registerUpload = multer({
  storage: registerStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Apenas imagens são permitidas'));
  }
});

// ============================================================
// REGISTRO DE USUÁRIO - COM IDADE
// ============================================================
router.post('/register', registerUpload.array('photos', 6), async function(req, res) {
  try {
    const body = req.body;
    const email = body.email;
    const password = body.password;
    const display_name = body.display_name;
    const user_type = body.user_type || 'user';
    const category = body.category;
    const phone = body.phone;
    const city = body.city;
    const state = body.state;
    const age = body.age;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    const validUserTypes = ['user', 'cliente', 'admin', 'acompanhante'];
    const userType = validUserTypes.includes(user_type) ? user_type : 'user';

    const validCategories = ['mulher', 'homem', 'casal', 'trans'];
    const userCategory = validCategories.includes(category) ? category : 'mulher';

    const existingUsers = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      console.log('❌ Email já cadastrado:', email);
      return res.status(400).json({ error: 'Email já cadastrado' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userId = crypto.randomUUID();
    const isVerified = userType === 'admin' ? 1 : 1;
    
    await query(
      'INSERT INTO users (id, email, password, user_type, role, is_verified, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
      [userId, email, hashedPassword, userType, userType === 'admin' ? 'admin' : 'user', isVerified, 1]
    );

    const profileId = crypto.randomUUID();
    const displayName = display_name || email.split('@')[0];
    
    const defaultAge = age ? parseInt(age) : 25;
    const defaultCity = city || 'São Paulo';
    const defaultState = state || 'SP';
    const defaultRateMin = body.rate_min || 300;
    const defaultRateMax = body.rate_max || 600;

    // ✅ FOTOS ENVIADAS NO CADASTRO
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    const photoUrls = uploadedFiles.map(f => `/uploads/photos/${f.filename}`);
    const coverPhoto = photoUrls.length > 0 ? photoUrls[0] : null;

    await query(
      `INSERT INTO profiles (
        id, user_id, name, display_name, category, age, city, state, phone,
        rate_min, rate_max, gender, is_visible, is_available,
        description, is_verified, is_highlight, photos, cover_photo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        profileId, userId, displayName, displayName, userCategory,
        defaultAge, defaultCity, defaultState, phone || '',
        defaultRateMin, defaultRateMax, 'female',
        1, 1, '', 0, 0,
        JSON.stringify(photoUrls), coverPhoto
      ]
    );

    const token = jwt.sign(
      { 
        id: userId, 
        email: email, 
        userType: userType,
        role: userType === 'admin' ? 'admin' : 'user',
        profileId: profileId,
        isAdmin: userType === 'admin'
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Usuário criado com sucesso!',
      token: token,
      user: {
        id: userId,
        email: email,
        user_type: userType,
        role: userType === 'admin' ? 'admin' : 'user',
        is_active: true,
        is_verified: true,
        profile: {
          id: profileId,
          display_name: displayName,
          name: displayName,
          category: userCategory,
          age: defaultAge,
          city: defaultCity,
          state: defaultState,
          phone: phone || '',
          rate_min: defaultRateMin,
          rate_max: defaultRateMax,
          is_verified: false,
          is_highlight: false,
          is_visible: true,
          is_available: true,
          photos: photoUrls,
          cover_photo: coverPhoto
        }
      }
    });

  } catch (error) {
    console.error('❌ Erro no registro:', error);
    res.status(500).json({ 
      error: 'Erro ao registrar usuário',
      details: error.message 
    });
  }
});

// ============================================================
// LOGIN DE USUÁRIO
// ============================================================
router.post('/login', async function(req, res) {
  try {
    const body = req.body;
    const email = body.email;
    const password = body.password;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    const users = await query(
      `SELECT u.*, p.id as profile_id, p.display_name, p.name, p.category, p.age, 
              p.city, p.state, p.phone, p.rate_min, p.rate_max,
              p.is_verified as profile_verified, p.is_highlight, 
              p.is_visible, p.is_available
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Email ou senha incorretos' });
    }

    const user = users[0];

    const passwordField = user.password_hash || user.password;
    if (!passwordField) {
      return res.status(401).json({ error: 'Email ou senha incorretos' });
    }

    const isValidPassword = await bcrypt.compare(password, passwordField);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Email ou senha incorretos' });
    }

    if (user.is_active === 0) {
      return res.status(403).json({ error: 'Conta desativada.' });
    }

    await query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    let profile = null;
    if (user.profile_id) {
      profile = {
        id: user.profile_id,
        display_name: user.display_name || user.name,
        name: user.name || user.display_name,
        category: user.category,
        age: user.age,
        city: user.city,
        state: user.state,
        phone: user.phone,
        rate_min: user.rate_min,
        rate_max: user.rate_max,
        is_verified: user.profile_verified || 0,
        is_highlight: user.is_highlight || 0,
        is_visible: user.is_visible || 1,
        is_available: user.is_available || 1
      };
    }

    // Cria perfil para admin se não tiver
    if (user.user_type === 'admin' && !profile) {
      try {
        const adminProfileId = crypto.randomUUID();
        await query(
          `INSERT INTO profiles (
            id, user_id, name, display_name, category, age, city, state,
            is_visible, is_available, description, rate_min, rate_max,
            is_verified, is_highlight, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [adminProfileId, user.id, 'Administrador', 'Administrador', 'mulher', 30, 'São Paulo', 'SP',
           1, 1, 'Perfil do administrador', 0, 0, 1, 0]
        );
        
        const adminProfiles = await query('SELECT * FROM profiles WHERE id = ?', [adminProfileId]);
        if (adminProfiles.length > 0) {
          const p = adminProfiles[0];
          profile = {
            id: p.id,
            display_name: p.display_name || p.name,
            name: p.name || p.display_name,
            category: p.category,
            age: p.age,
            city: p.city,
            state: p.state,
            phone: p.phone || null,
            rate_min: p.rate_min || 0,
            rate_max: p.rate_max || 0,
            is_verified: p.is_verified || 1,
            is_highlight: p.is_highlight || 0,
            is_visible: p.is_visible || 1,
            is_available: p.is_available || 1
          };
        }
      } catch (profileError) {
        console.log('⚠️ Erro ao criar perfil do admin:', profileError.message);
      }
    }

    // 🔑 TOKEN COM role E isAdmin
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        userType: user.user_type,
        role: user.role || user.user_type || 'user',
        profileId: profile?.id || null,
        isAdmin: user.role === 'admin' || user.user_type === 'admin'
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token: token,
      user: {
        id: user.id,
        email: user.email,
        user_type: user.user_type,
        role: user.role || user.user_type || 'user',
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        profile: profile ? {
          id: profile.id,
          display_name: profile.display_name || profile.name,
          name: profile.name || profile.display_name,
          category: profile.category,
          age: profile.age,
          city: profile.city,
          state: profile.state,
          rate_min: profile.rate_min,
          rate_max: profile.rate_max,
          phone: profile.phone,
          is_verified: profile.is_verified === 1,
          is_highlight: profile.is_highlight === 1,
          is_visible: profile.is_visible === 1,
          is_available: profile.is_available === 1
        } : null
      }
    });

  } catch (error) {
    console.error('❌ Erro no login:', error);
    res.status(500).json({ 
      error: 'Erro ao fazer login',
      details: error.message 
    });
  }
});

// ============================================================
// VERIFICAR TOKEN
// ============================================================
router.get('/verify', async function(req, res) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        error: 'Token não fornecido' 
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const users = await query(
      `SELECT u.*, p.id as profile_id, p.display_name, p.name
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.id = ?`,
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Usuário não encontrado' 
      });
    }

    const user = users[0];
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        user_type: user.user_type,
        role: user.role || user.user_type || 'user',
        is_active: user.is_active === 1,
        is_verified: user.is_verified === 1,
        profile: user.profile_id ? {
          id: user.profile_id,
          display_name: user.display_name || user.name,
          name: user.name || user.display_name
        } : null
      }
    });
  } catch (error) {
    console.error('❌ Erro ao verificar token:', error);
    res.status(401).json({ 
      success: false, 
      error: 'Token inválido ou expirado' 
    });
  }
});

module.exports = router;