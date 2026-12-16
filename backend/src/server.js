const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// ============================================================
// ✅ CARREGAR VARIÁVEIS DE AMBIENTE CORRETAMENTE
// ============================================================
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env.development';
require('dotenv').config({ path: envFile });

if (!process.env.PORT) {
  require('dotenv').config();
}

console.log(`🔧 Ambiente: ${process.env.NODE_ENV}`);
console.log(`📄 Arquivo .env usado: ${envFile}`);

const { testConnection } = require('./config/database');
const { runMigrations } = require('./migrations/index');

const app = express();

// 🔧 CORRIGIDO: Pega a porta do .env ou usa 5001 como fallback
const PORT = process.env.PORT || 5001;
const isProduction = process.env.NODE_ENV === 'production';

console.log(`🌐 Ambiente: ${process.env.NODE_ENV || 'development'}`);
console.log(`📡 Porta: ${PORT} (definida no .env)`);

// ============================================================
// ✅ FUNÇÃO PARA CRIAR PASTAS RECURSIVAMENTE
// ============================================================
function ensureDirectoryExists(dirPath) {
  if (!dirPath) return false;
  
  if (fs.existsSync(dirPath)) {
    return true;
  }
  
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`📁 Pasta criada: ${dirPath}`);
    return true;
  } catch (error) {
    console.error(`❌ Erro ao criar pasta ${dirPath}:`, error.message);
    try {
      fs.mkdirSync(dirPath, { recursive: true, mode: 0o777 });
      console.log(`📁 Pasta criada (com permissões): ${dirPath}`);
      return true;
    } catch (retryError) {
      console.error(`❌ Falha ao criar pasta ${dirPath}:`, retryError.message);
      return false;
    }
  }
}

// ============================================================
// ✅ FUNÇÃO PARA LIMPAR URLS NAS RESPOSTAS (CORRIGIDA)
// ============================================================
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = function(data) {
    if (data && typeof data === 'object') {
      const cleanUrls = (obj) => {
        if (!obj) return obj;
        if (Array.isArray(obj)) {
          return obj.map(item => cleanUrls(item));
        }
        if (typeof obj === 'object') {
          const cleaned = {};
          for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string' && 
                (key.includes('url') || key.includes('image') || key.includes('avatar') || 
                 key.includes('photo') || key.includes('cover') || key.includes('banner') ||
                 key.includes('file') || key.includes('picture') || key.includes('thumb'))) {
              let cleanValue = value
                .replace(/https:\/\/https:\/\//g, 'https://')
                .replace(/http:\/\/http:\/\//g, 'http://')
                .replace(/https:\/\/http:\/\//g, 'https://')
                .replace(/http:\/\/https:\/\//g, 'https://')
                .replace(/localhost:5002/g, 'acompanhantevipp.com')
                .replace(/127.0.0.1:5002/g, '127.0.0.1:5001')
                .replace(/:\/\/5002/g, '://acompanhantevipp.com');
              
              if (cleanValue.startsWith('/') && !cleanValue.startsWith('//')) {
                const baseUrl = isProduction ? 'https://acompanhantevipp.com' : `http://localhost:${PORT}`;
                cleanValue = `${baseUrl}${cleanValue}`;
              }
              cleaned[key] = cleanValue;
            } else if (typeof value === 'object' && value !== null) {
              cleaned[key] = cleanUrls(value);
            } else {
              cleaned[key] = value;
            }
          }
          return cleaned;
        }
        return obj;
      };
      data = cleanUrls(data);
    }
    return originalJson.call(this, data);
  };
  next();
});

// ============================================================
// ✅ MIDDLEWARE DE LOG - DESATIVADO EM PRODUÇÃO
// ============================================================
if (!isProduction) {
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
}

// Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// ============================================================
// ✅ CORS CORRIGIDO - MAIS PERMISSIVO EM DESENVOLVIMENTO
// ============================================================
const allowedOrigins = isProduction 
  ? ['https://acompanhantevipp.com', 'https://www.acompanhantevipp.com']
  : [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3002',
      'https://acompanhantevipp.com',
      'http://localhost:5002',
      'https://acompanhantevipp.com',
      'http://acompanhantevipp.com'
    ];

app.use(cors({
  origin: function (origin, callback) {
    if (!isProduction) {
      return callback(null, true);
    }
    
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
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

app.options('*', cors());

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ============================================================
// ✅ CONFIGURAÇÃO DO CAMINHO PÚBLICO - FORÇADO!
// ============================================================
let publicPath;

// ✅ FORÇAR O CAMINHO ABSOLUTO CORRETO
publicPath = '/home/acompanhantevipp/htdocs/acompanhantevipp.com/backend/public';

console.log('📂 Public path (FORÇADO):', publicPath);

// Criar a pasta se não existir
if (!ensureDirectoryExists(publicPath)) {
  console.warn('⚠️ Não foi possível criar o diretório principal. Usando caminho alternativo...');
  publicPath = path.join(__dirname, '../public');
  ensureDirectoryExists(publicPath);
}

const uploadsPath = path.join(publicPath, 'uploads/photos');
const logoPath = path.join(publicPath, 'uploads/logo');
const bannersPath = path.join(publicPath, 'uploads/banners');
const imagesPath = path.join(publicPath, 'images');

console.log('📁 Criando estrutura de pastas...');
const directories = [
  publicPath,
  path.join(publicPath, 'uploads'),
  uploadsPath,
  logoPath,
  bannersPath,
  imagesPath,
  path.join(publicPath, 'uploads/temp')
];

directories.forEach(dir => ensureDirectoryExists(dir));

// ============================================================
// CONFIGURAÇÃO DO MULTER PARA UPLOAD
// ============================================================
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

// ✅ SERVE ARQUIVOS ESTÁTICOS (IMAGENS, UPLOADS)
app.use('/uploads', express.static(path.join(publicPath, 'uploads')));
app.use('/images', express.static(path.join(publicPath, 'images')));

// ============================================================
// ROTAS DA LOGO
// ============================================================
app.get('/api/logo', function(req, res) {
  try {
    if (fs.existsSync(logoPath)) {
      const files = fs.readdirSync(logoPath);
      const logoFile = files.find(function(f) { return f.startsWith('logo.'); });
      if (logoFile) {
        return res.json({ success: true, url: '/uploads/logo/' + logoFile });
      }
    }
    res.json({ success: true, url: '/images/logo-default.svg' });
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
    if (fs.existsSync(logoPath)) {
      const files = fs.readdirSync(logoPath);
      for (var i = 0; i < files.length; i++) {
        var file = files[i];
        if (file.startsWith('logo.')) {
          fs.unlinkSync(path.join(logoPath, file));
        }
      }
    }
  } catch (error) {
    console.log('⚠️ Erro ao deletar logo:', error.message);
  }
  res.json({ success: true, message: '✅ Logo restaurada com sucesso!', url: '/images/logo-default.svg' });
});

// ============================================================
// ✅ RATE LIMITING
// ============================================================
var limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 2000 : 10000,
  skip: function(req) {
    return req.path === '/api/media/upload' || 
           req.path.startsWith('/uploads/') ||
           req.path.startsWith('/images/') ||
           req.path === '/health' ||
           req.path === '/api/payments/ipn' ||
           req.path === '/api/banners' ||
           req.path.startsWith('/api/banners/') ||
           req.path === '/api/profiles' ||
           req.path.startsWith('/api/profiles/') ||
           req.path === '/api/admin/banners' ||
           req.path.startsWith('/api/admin/banners/') ||
           req.path === '/api/admin/stats';
  },
  skipFailedRequests: false,
  skipSuccessfulRequests: false,
  keyGenerator: function(req) {
    return req.ip + (req.headers['user-agent'] || '');
  }
});

if (isProduction) {
  app.use('/api', limiter);
  console.log('⚠️ Rate limit ATIVADO em produção');
} else {
  console.log('⚠️ Rate limit DESABILITADO em desenvolvimento');
}

// ============================================================
// ⭐ ROTA DE FALLBACK PARA UPLOAD DE BANNER (COMPATIBILIDADE)
// ============================================================
app.post('/api/admin/upload-banner', async (req, res, next) => {
  console.log('🔄 [FALLBACK] Redirecionando upload para /api/admin/banners/upload-banner');
  
  const multer = require('multer');
  const path = require('path');
  const fs = require('fs');
  
  const bannerStorage = multer.diskStorage({
    destination: function(req, file, cb) {
      const uploadDir = path.join(__dirname, '../public/uploads/banners');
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

  bannerUpload.single('banner')(req, res, function(err) {
    if (err) {
      console.error('❌ Erro no upload fallback:', err);
      if (err instanceof multer.MulterError) {
        if (err.code === 'FILE_TOO_LARGE') {
          return res.status(400).json({ 
            success: false, 
            error: 'Arquivo muito grande. Máximo 5MB.' 
          });
        }
        return res.status(400).json({ 
          success: false, 
          error: `Erro no upload: ${err.message}` 
        });
      }
      return res.status(400).json({ 
        success: false, 
        error: err.message || 'Erro no upload' 
      });
    }
    
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false, 
          error: 'Nenhuma imagem enviada' 
        });
      }

      const imageUrl = `/uploads/banners/${req.file.filename}`;
      console.log('✅ Upload fallback realizado com sucesso:', imageUrl);

      res.json({
        success: true,
        url: imageUrl,
        message: 'Imagem enviada com sucesso!'
      });
    } catch (error) {
      console.error('❌ Erro ao processar upload fallback:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  });
});
console.log('✅ [ROUTES] /api/admin/upload-banner registrada (fallback)');

// ============================================================
// ✅ ROTAS - TODAS CENTRALIZADAS NO index.js
// ============================================================
app.use('/api', require('./routes/index'));

console.log('✅ [ROUTES] Todas as rotas registradas via index.js!');

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/health', function(req, res) {
  const dirs = {
    public: fs.existsSync(publicPath),
    uploads: fs.existsSync(uploadsPath),
    logo: fs.existsSync(logoPath),
    banners: fs.existsSync(bannersPath),
    images: fs.existsSync(imagesPath)
  };
  
  res.json({ 
    status: 'OK', 
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    message: '🚀 Servidor rodando com sucesso!',
    uploadPath: publicPath,
    directories: dirs,
    database: 'MySQL'
  });
});

app.get('/', function(req, res) {
  res.json({ 
    message: 'Bem-vindo à API AcompanhanteVip',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// ============================================================
// ✅ ROTA DE TESTE CORS
// ============================================================
app.get('/api/test-cors', function(req, res) {
  res.json({
    success: true,
    message: 'CORS está funcionando!',
    origin: req.headers.origin || 'sem origem',
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// ============================================================
// TRATAMENTO DE ERROS
// ============================================================
app.use(function(err, req, res, next) {
  console.error('❌ Erro:', err.message);
  if (!isProduction) {
    console.error('❌ Stack:', err.stack);
  }
  
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ 
      error: 'CORS bloqueado', 
      message: 'A origem não é permitida' 
    });
  }
  
  res.status(500).json({ 
    error: 'Erro interno do servidor',
    message: isProduction ? undefined : err.message
  });
});

// ============================================================
// INICIAR SERVIDOR COM MIGRAÇÕES
// ============================================================
async function startServer() {
  try {
    console.log('📦 Verificando banco de dados...');
    await runMigrations();
    console.log('✅ Migrações verificadas!');
    
    const dbConnected = await testConnection();
    
    app.listen(PORT, function() {
      console.log('========================================');
      console.log('🚀 Server running on port ' + PORT);
      console.log('📍 Health check: http://localhost:' + PORT + '/health');
      console.log('🔗 API base: http://localhost:' + PORT + '/api');
      console.log('🧪 Test CORS: http://localhost:' + PORT + '/api/test-cors');
      console.log('📁 Uploads: http://localhost:' + PORT + '/uploads');
      console.log('📂 Public path: ' + publicPath);
      console.log('🌐 Ambiente: ' + (isProduction ? 'PRODUÇÃO' : 'DESENVOLVIMENTO'));
      console.log('⚠️ Rate limit: ' + (isProduction ? 'ATIVADO' : 'DESABILITADO'));
      console.log('🌐 CORS: ' + (isProduction ? 'Restrito para acompanhantevipp.com' : 'Aberto para desenvolvimento'));
      console.log('📊 Banco: ' + (dbConnected ? '✅ MySQL Conectado' : '❌ Desconectado'));
      
      console.log('📁 Status das pastas:');
      console.log(`   Public: ${fs.existsSync(publicPath) ? '✅' : '❌'}`);
      console.log(`   Uploads: ${fs.existsSync(uploadsPath) ? '✅' : '❌'}`);
      console.log(`   Logo: ${fs.existsSync(logoPath) ? '✅' : '❌'}`);
      console.log(`   Banners: ${fs.existsSync(bannersPath) ? '✅' : '❌'}`);
      console.log('========================================');
    });
  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;