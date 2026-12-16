const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { query } = require('../config/database');
const auth = require('../middleware/auth');

// ============================================================
// FUNÇÃO PARA GERAR NOME COM BASE NO USUÁRIO
// ============================================================
async function generateUserFilename(userId, originalName) {
  try {
    let displayName = 'usuario';
    
    if (userId) {
      const result = await query(
        'SELECT display_name FROM profiles WHERE user_id = ?',
        [userId]
      );
      if (result && result.length > 0) {
        displayName = result[0].display_name || 'usuario';
      }
    }
    
    // Limpar o nome
    const cleanName = displayName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_]/g, '_')
      .substring(0, 30);
    
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(originalName);
    
    return `${cleanName}_${timestamp}_${randomId}${ext}`;
  } catch (error) {
    console.error('❌ Erro ao gerar nome:', error);
    return `usuario_${Date.now()}_${Math.round(Math.random() * 1E9)}${path.extname(originalName)}`;
  }
}

// ============================================================
// CONFIGURAÇÃO DE UPLOAD DE FOTOS (COM RENOME AUTOMÁTICO)
// ============================================================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/photos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: async function (req, file, cb) {
    try {
      const userId = req.user?.id || req.userId;
      const filename = await generateUserFilename(userId, file.originalname);
      console.log(`📸 [RENAME] ${file.originalname} -> ${filename}`);
      cb(null, filename);
    } catch (error) {
      console.error('❌ Erro no rename:', error);
      const filename = `photo_${Date.now()}_${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
      cb(null, filename);
    }
  }
});

// ============================================================
// CONFIGURAÇÃO DE UPLOAD DE AVATAR
// ============================================================
const avatarStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: async function (req, file, cb) {
    try {
      const userId = req.user?.id || req.userId;
      const filename = await generateUserFilename(userId, file.originalname);
      console.log(`📸 [AVATAR] ${file.originalname} -> ${filename}`);
      cb(null, filename);
    } catch (error) {
      const filename = `avatar_${Date.now()}_${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
      cb(null, filename);
    }
  }
});

// ============================================================
// CONFIGURAÇÃO DE UPLOAD DE STORIES
// ============================================================
const storyStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../public/uploads/stories');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: async function (req, file, cb) {
    try {
      const userId = req.user?.id || req.userId;
      const filename = await generateUserFilename(userId, file.originalname);
      console.log(`📸 [STORY] ${file.originalname} -> ${filename}`);
      cb(null, filename);
    } catch (error) {
      const filename = `story_${Date.now()}_${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
      cb(null, filename);
    }
  }
});

// ============================================================
// MULTER CONFIGS
// ============================================================
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens são permitidas'));
    }
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens são permitidas'));
    }
  }
});

const storyUpload = multer({
  storage: storyStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens e vídeos são permitidos para stories'));
    }
  }
});

// ============================================================
// ROTAS
// ============================================================
router.post('/upload', auth, upload.single('photo'), async (req, res) => {
  try {
    let profileId = req.body.profileId || req.body.profile_id || req.query.profileId;
    
    if (!profileId && req.user?.id) {
      const profileResult = await query(
        'SELECT id FROM profiles WHERE user_id = ?',
        [req.user.id]
      );
      if (profileResult && profileResult.length > 0) {
        profileId = profileResult[0].id;
      }
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma imagem enviada' });
    }

    if (!profileId) {
      return res.status(400).json({ 
        success: false, 
        error: 'ID do perfil não fornecido' 
      });
    }

    const profileResult = await query(
      'SELECT id, photos, cover_photo FROM profiles WHERE id = ?',
      [profileId]
    );
    
    if (!profileResult || profileResult.length === 0) {
      return res.status(404).json({ success: false, error: 'Perfil não encontrado' });
    }

    const photoUrl = `/uploads/photos/${req.file.filename}`;

    let photos = profileResult[0].photos || [];
    if (typeof photos === 'string') {
      try { photos = JSON.parse(photos); } catch { photos = []; }
    }
    if (!Array.isArray(photos)) photos = [];

    photos.push(photoUrl);

    let coverPhoto = profileResult[0].cover_photo;
    if (photos.length === 1) {
      coverPhoto = photoUrl;
    }

    await query(
      'UPDATE profiles SET photos = ?, cover_photo = ?, updated_at = NOW() WHERE id = ?',
      [JSON.stringify(photos), coverPhoto, profileId]
    );

    const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';

    res.json({
      success: true,
      url: photoUrl,
      filename: req.file.filename,
      photos: photos.map(p => p.startsWith('http') ? p : `${baseUrl}${p}`),
      cover_photo: coverPhoto ? (coverPhoto.startsWith('http') ? coverPhoto : `${baseUrl}${coverPhoto}`) : null,
      message: 'Foto enviada com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro no upload:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// AVATAR
// ============================================================
router.post('/avatar', auth, avatarUpload.single('avatar'), async (req, res) => {
  try {
    let profileId = req.body.profileId || req.body.profile_id || req.query.profileId;
    
    if (!profileId && req.user?.id) {
      const profileResult = await query(
        'SELECT id FROM profiles WHERE user_id = ?',
        [req.user.id]
      );
      if (profileResult && profileResult.length > 0) {
        profileId = profileResult[0].id;
      }
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma imagem enviada' });
    }

    if (!profileId) {
      return res.status(400).json({ success: false, error: 'ID do perfil não fornecido' });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    await query(
      'UPDATE profiles SET avatar = ?, updated_at = NOW() WHERE id = ?',
      [avatarUrl, profileId]
    );

    res.json({
      success: true,
      url: avatarUrl,
      filename: req.file.filename,
      message: 'Avatar atualizado com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro no upload avatar:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// STORY
// ============================================================
router.post('/story/upload', auth, storyUpload.single('media'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma mídia enviada' });
    }

    const mediaUrl = `/uploads/stories/${req.file.filename}`;
    const mediaType = req.file.mimetype.startsWith('video/') ? 'video' : 'image';

    res.json({
      success: true,
      url: mediaUrl,
      filename: req.file.filename,
      media_type: mediaType,
      message: 'Mídia para story enviada com sucesso!'
    });

  } catch (error) {
    console.error('❌ Erro no upload story:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// LISTAR FOTOS
// ============================================================
router.get('/profile/:profileId', async (req, res) => {
  try {
    const result = await query(
      'SELECT id, photos, cover_photo FROM profiles WHERE id = ?',
      [req.params.profileId]
    );

    if (!result || result.length === 0) {
      return res.json({ success: true, photos: [], cover_photo: null });
    }

    const profile = result[0];
    let photos = profile.photos || [];
    if (typeof photos === 'string') {
      try { photos = JSON.parse(photos); } catch { photos = []; }
    }
    if (!Array.isArray(photos)) photos = [];

    const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';

    res.json({
      success: true,
      photos: photos.map(p => p.startsWith('http') ? p : `${baseUrl}${p}`),
      cover_photo: profile.cover_photo ? 
        (profile.cover_photo.startsWith('http') ? profile.cover_photo : `${baseUrl}${profile.cover_photo}`) : null
    });
  } catch (error) {
    console.error('❌ Erro ao listar fotos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// REMOVER FOTO
// ============================================================
router.delete('/:profileId/:photoIndex', auth, async (req, res) => {
  try {
    const { profileId, photoIndex } = req.params;

    const result = await query(
      'SELECT id, photos, cover_photo FROM profiles WHERE id = ?',
      [profileId]
    );

    if (!result || result.length === 0) {
      return res.status(404).json({ success: false, error: 'Perfil não encontrado' });
    }

    const profile = result[0];
    let photos = profile.photos || [];
    if (typeof photos === 'string') {
      try { photos = JSON.parse(photos); } catch { photos = []; }
    }
    if (!Array.isArray(photos)) photos = [];

    const index = parseInt(photoIndex);
    if (index < 0 || index >= photos.length) {
      return res.status(400).json({ success: false, error: 'Índice inválido' });
    }

    const removedPhoto = photos[index];
    photos.splice(index, 1);

    let coverPhoto = profile.cover_photo;
    if (coverPhoto === removedPhoto) {
      coverPhoto = photos.length > 0 ? photos[0] : null;
    }

    await query(
      'UPDATE profiles SET photos = ?, cover_photo = ?, updated_at = NOW() WHERE id = ?',
      [JSON.stringify(photos), coverPhoto, profileId]
    );

    const filePath = path.join(__dirname, '../../public', removedPhoto);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    const baseUrl = process.env.BASE_URL || 'https://acompanhantevipp.com';

    res.json({
      success: true,
      photos: photos.map(p => `${baseUrl}${p}`),
      cover_photo: coverPhoto ? `${baseUrl}${coverPhoto}` : null
    });
  } catch (error) {
    console.error('❌ Erro ao remover foto:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// DEFINIR COVER
// ============================================================
router.post('/cover/:profileId', auth, async (req, res) => {
  try {
    const { profileId } = req.params;
    const { photoUrl } = req.body;
    const userId = req.user?.id;

    if (!photoUrl) {
      return res.status(400).json({ 
        success: false, 
        error: 'URL da foto é obrigatória' 
      });
    }

    const profileCheck = await query(
      'SELECT id, user_id FROM profiles WHERE id = ?',
      [profileId]
    );

    if (!profileCheck || profileCheck.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Perfil não encontrado' 
      });
    }

    const profile = profileCheck[0];
    const userCheck = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    const isAdmin = userCheck[0]?.user_type === 'admin';
    const isOwner = profile.user_id === userId;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ 
        success: false, 
        error: 'Acesso negado' 
      });
    }

    await query(
      'UPDATE profiles SET cover_photo = ?, updated_at = NOW() WHERE id = ?',
      [photoUrl, profileId]
    );

    res.json({
      success: true,
      cover_photo: photoUrl,
      message: 'Foto de capa atualizada com sucesso'
    });
  } catch (error) {
    console.error('❌ Erro ao definir cover:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message
    });
  }
});

module.exports = router;