const jwt = require('jsonwebtoken');

module.exports = async (req, res, next) => {
  console.log('🔐 [auth] INICIANDO autenticação...');
  
  try {
    // 1. PEGAR O TOKEN DO HEADER
    const authHeader = req.headers.authorization;
    console.log('🔐 [auth] Header Authorization:', authHeader ? 'Presente' : 'Ausente');
    
    if (!authHeader) {
      console.log('❌ [auth] Header Authorization não encontrado');
      return res.status(401).json({ 
        success: false,
        error: 'Token não fornecido' 
      });
    }

    // 2. EXTRAIR O TOKEN (Bearer token)
    const token = authHeader.replace('Bearer ', '').trim();
    console.log('🔐 [auth] Token extraído:', token ? 'Sim' : 'Não');
    
    if (!token) {
      console.log('❌ [auth] Token vazio');
      return res.status(401).json({ 
        success: false,
        error: 'Token não fornecido' 
      });
    }

    // 3. VERIFICAR O TOKEN
    const JWT_SECRET = process.env.JWT_SECRET || 'acompanhantevip_super_secret_jwt_key_2024';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    console.log('🔐 [auth] Token decodificado:', {
      id: decoded.id,
      email: decoded.email,
      user_type: decoded.user_type || decoded.userType,
      isAdmin: decoded.isAdmin,
      role: decoded.role
    });
    
    // 4. ADICIONAR DADOS DO USUÁRIO AO REQ
    const userType = decoded.user_type || decoded.userType || 'user';
    const role = decoded.role || userType;
    
    req.userId = decoded.id;
    req.user = {
      id: decoded.id,
      email: decoded.email,
      user_type: userType,
      role: role
    };
    req.userType = userType;
    req.profileId = decoded.profileId || null;
    
    // ✅ VERIFICAR SE É ADMIN POR VÁRIOS CAMPOS (incluindo super_admin)
    const isAdmin = userType === 'admin' || 
                    userType === 'super_admin' ||
                    decoded.isAdmin === true || 
                    decoded.role === 'admin' ||
                    decoded.role === 'super_admin' ||
                    decoded.user_type === 'admin' ||
                    decoded.user_type === 'super_admin';
    
    req.isAdmin = isAdmin;
    
    console.log(`✅ [auth] Autenticado: ${req.user.email} (${req.user.user_type})`);
    console.log(`   - userId: ${req.userId}`);
    console.log(`   - userType: ${req.userType}`);
    console.log(`   - isAdmin: ${req.isAdmin}`);
    console.log(`   - role: ${role}`);
    console.log('🔐 [auth] Chamando next()...');
    next();
    
  } catch (error) {
    console.error('❌ [auth] Erro na autenticação:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false,
        error: 'Token inválido' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false,
        error: 'Token expirado' 
      });
    }
    
    return res.status(401).json({ 
      success: false,
      error: 'Token inválido ou expirado' 
    });
  }
};