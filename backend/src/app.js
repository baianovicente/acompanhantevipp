const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
require('dotenv').config();

// Importar database
require('./config/database');

const app = express();
const PORT = process.env.PORT || 5001;

console.log('🚀 [SERVER] Iniciando servidor...');
console.log('📂 [SERVER] Diretório atual:', __dirname);

// ============================================================
// ✅ MIDDLEWARE DE LOG GLOBAL
// ============================================================
app.use(function(req, res, next) {
  const start = Date.now();
  
  const originalJson = res.json;
  res.json = function(data) {
    console.log('📨 [RESPONSE] Status:', res.statusCode);
    console.log('📦 [RESPONSE] Dados:', JSON.stringify(data).substring(0, 200) + '...');
    originalJson.call(this, data);
  };
  
  console.log('🚀 [REQUEST] ========================================');
  console.log(`📌 [REQUEST] ${req.method} ${req.url}`);
  console.log(`📌 [REQUEST] Headers:`, {
    'authorization': req.headers.authorization ? 'Bearer ***' : 'none',
    'content-type': req.headers['content-type'],
    'origin': req.headers.origin
  });
  console.log(`📌 [REQUEST] Body:`, req.body);
  console.log(`📌 [REQUEST] Query:`, req.query);
  console.log(`📌 [REQUEST] Params:`, req.params);
  
  next();
});

// Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'https://acompanhantevipp.com',
      'http://localhost:5002',
      'http://192.168.1.207:3000',
      'http://192.168.1.207:3001',
      'https://acompanhantevipp.com',
      'http://acompanhantevipp.com'
    ];
    
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      console.log(`❌ CORS bloqueado para origem: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'Cache-Control', 
    'Pragma', 
    'Accept',
    'X-Requested-With'
  ],
  exposedHeaders: ['Content-Length', 'X-Request-Id']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================
// CONFIGURAÇÃO DO MULTER PARA UPLOAD
// ============================================================
const publicPath = path.join(__dirname, '../public');
console.log('📂 Public path:', publicPath);

const uploadsPath = path.join(publicPath, 'uploads/photos');
const logoPath = path.join(publicPath, 'uploads/logo');
const bannersPath = path.join(publicPath, 'uploads/banners');

if (!fs.existsSync(uploadsPath)) fs.mkdirSync(uploadsPath, { recursive: true });
if (!fs.existsSync(logoPath)) fs.mkdirSync(logoPath, { recursive: true });
if (!fs.existsSync(bannersPath)) fs.mkdirSync(bannersPath, { recursive: true });

const logoStorage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, logoPath);
  },
  filename: function(req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, 'logo' + ext);
  }
});

const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens PNG, JPG, WEBP ou SVG são permitidas'));
    }
  }
});

// Servir arquivos estáticos
app.use('/uploads', express.static(path.join(publicPath, 'uploads')));
app.use('/images', express.static(path.join(publicPath, 'images')));

// ============================================================
// ROTAS DA LOGO
// ============================================================
app.get('/api/logo', function(req, res) {
  try {
    const files = fs.readdirSync(logoPath);
    const logoFile = files.find(function(f) { return f.startsWith('logo.'); });
    if (logoFile) {
      res.json({ success: true, url: '/uploads/logo/' + logoFile });
    } else {
      res.json({ success: true, url: '/images/logo-default.svg' });
    }
  } catch (error) {
    res.json({ success: true, url: '/images/logo-default.svg' });
  }
});

app.post('/api/logo/upload', logoUpload.single('logo'), function(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nenhuma imagem enviada' });
    }
    const logoUrl = '/uploads/logo/' + req.file.filename;
    res.json({ success: true, url: logoUrl, message: '✅ Logo atualizada com sucesso!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/logo/reset', function(req, res) {
  try {
    const files = fs.readdirSync(logoPath);
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      if (file.startsWith('logo.')) {
        fs.unlinkSync(path.join(logoPath, file));
      }
    }
  } catch (error) {
    console.log('⚠️ Erro ao deletar logo:', error.message);
  }
  res.json({ success: true, message: '✅ Logo restaurada com sucesso!', url: '/images/logo-default.svg' });
});

// ============================================================
// RATE LIMITING
// ============================================================
var limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10000,
  skip: function(req) {
    return req.path === '/api/media/upload' || 
           req.path.startsWith('/uploads/') ||
           req.path.startsWith('/images/') ||
           req.path === '/health' ||
           req.path === '/api/payments/ipn';
  },
  skipFailedRequests: true,
  skipSuccessfulRequests: true,
  keyGenerator: function(req) {
    return req.ip + req.headers['user-agent'];
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use('/api', limiter);
} else {
  console.log('⚠️ Rate limit desabilitado em modo desenvolvimento');
}

// ============================================================
// ROTAS DA API - INDEPENDENTES
// ============================================================
console.log('📌 [ROUTES] Registrando rotas...');

app.use('/api/auth', require('./routes/auth'));
console.log('✅ [ROUTES] /api/auth registrada');

app.use('/api/profiles', require('./routes/profiles'));
console.log('✅ [ROUTES] /api/profiles registrada');

app.use('/api/media', require('./routes/media'));
app.use('/api/stats', require('./routes/stats'));
console.log('✅ [ROUTES] /api/media registrada');

// ============================================================
// ✅ ROTA DE BANNERS - USANDO publicBanners (INDEPENDENTE)
// ============================================================
app.use('/api/banners', require('./routes/publicBanners'));
console.log('✅ [ROUTES] /api/banners registrada (pública)');

app.use('/api/payments', require('./routes/payments'));
console.log('✅ [ROUTES] /api/payments registrada');

app.use('/api/plans', require('./routes/plans'));
console.log('✅ [ROUTES] /api/plans registrada');

app.use('/api/subscriptions', require('./routes/subscriptions'));
console.log('✅ [ROUTES] /api/subscriptions registrada');

// ============================================================
// ✅ ROTA DE TRIAL - SISTEMA DE 30 DIAS GRÁTIS
// ============================================================
console.log('🔍 [DEBUG] ANTES de carregar trial.js...');
console.log('🔍 [DEBUG] Tentando carregar:', path.join(__dirname, 'routes', 'trial.js'));

try {
  const trialModule = require('./routes/trial');
  console.log('✅ [DEBUG] trial.js carregado com sucesso!');
  console.log('📋 [DEBUG] trialModule:', typeof trialModule);
  console.log('📋 [DEBUG] Propriedades:', Object.keys(trialModule));
  app.use('/api/trial', trialModule);
  console.log('✅ [ROUTES] /api/trial registrada (30 dias grátis)');
} catch (error) {
  console.error('❌ [DEBUG] ERRO ao carregar trial.js:', error.message);
  console.error('❌ [DEBUG] Stack:', error.stack);
}
console.log('🔍 [DEBUG] DEPOIS de registrar trial');

app.use('/api/admin', require('./routes/admin'));
console.log('✅ [ROUTES] /api/admin registrada');

app.use('/api/admin/payments', require('./routes/adminPayments'));
console.log('✅ [ROUTES] /api/admin/payments registrada');

console.log('✅ [ROUTES] /api/admin/stats registrada');

app.use('/api/admin/banners', require('./routes/adminBanners'));
console.log('✅ [ROUTES] /api/admin/banners registrada');

app.use('/api/admin/users', require('./routes/adminUsers'));
console.log('✅ [ROUTES] /api/admin/users registrada');

app.use('/api/support', require('./routes/support'));
app.use('/api/favorites', require('./routes/favorites'));
console.log('✅ [ROUTES] /api/favorites registrada');

app.use('/api/status', require('./routes/status'));
console.log('✅ [ROUTES] /api/status registrada');

console.log('✅ [ROUTES] Todas as rotas registradas!');

// Health check
app.get('/health', function(req, res) {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: '🚀 Servidor rodando com sucesso!'
  });
});

app.get('/', function(req, res) {
  res.json({ 
    message: 'Bem-vindo à API AcompanhanteVip',
    version: '1.0.0'
  });
});

// Tratamento de erros
app.use(function(err, req, res, next) {
  console.error('❌ Erro:', err.message);
  console.error('❌ Stack:', err.stack);
  
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ 
      error: 'CORS bloqueado', 
      message: 'A origem não é permitida' 
    });
  }
  
  res.status(500).json({ 
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, function() {
  console.log('🚀 Server running on port ' + PORT);
  console.log('📍 Health check: http://localhost:' + PORT + '/health');
  console.log('🔗 API base: http://localhost:' + PORT + '/api');
  console.log('📁 Uploads: http://localhost:' + PORT + '/uploads');
  console.log('📂 Public path: ' + publicPath);
  console.log('⚠️ Rate limit: ' + (process.env.NODE_ENV === 'production' ? 'ATIVADO' : 'DESABILITADO'));
  console.log('🌐 CORS: Permitido para localhost:3000, 3001 e acompanhantevipp.com');
  console.log('🎁 TRIAL: Sistema de 30 dias grátis ATIVADO!');
});

// Verificar todas as rotas registradas
console.log('🔍 [SERVER] Verificando rotas registradas...');
const routes = app._router?.stack || [];
routes.forEach((layer, i) => {
  if (layer.route) {
    console.log(`  ${i+1}. ${layer.route.path}`);
  }
});

module.exports = app;