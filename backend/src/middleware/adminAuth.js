const auth = require('./auth');

module.exports = async (req, res, next) => {
  console.log('🛂 [adminAuth] INICIANDO verificação...');
  
  try {
    // Primeiro verifica se o token é válido
    await auth(req, res, (err) => {
      if (err) {
        console.log('❌ [adminAuth] Erro no auth:', err);
        return res.status(401).json({ error: 'Token inválido' });
      }
      
      console.log('🛂 [adminAuth] auth() completou.');
      console.log('🛂 [adminAuth] userType:', req.userType);
      console.log('🛂 [adminAuth] isAdmin:', req.isAdmin);
      console.log('🛂 [adminAuth] userId:', req.userId);
      console.log('🛂 [adminAuth] req.user:', req.user);
      
      // ✅ VERIFICA SE É ADMIN POR VÁRIOS CAMPOS (incluindo super_admin)
      const isAdmin = req.isAdmin === true || 
                      req.userType === 'admin' || 
                      req.userType === 'super_admin' ||
                      req.user?.user_type === 'admin' ||
                      req.user?.user_type === 'super_admin' ||
                      req.user?.role === 'admin' ||
                      req.user?.role === 'super_admin' ||
                      req.user?.isAdmin === true ||
                      (req.user && req.user.user_type === 'admin') ||
                      (req.user && req.user.user_type === 'super_admin') ||
                      (req.user && req.user.isAdmin === true);
      
      // ✅ SE NÃO TIVER userType, tenta extrair do req.user
      if (!req.userType && req.user) {
        req.userType = req.user.user_type || req.user.role || 'user';
      }
      
      console.log('🛂 [adminAuth] isAdmin final:', isAdmin);
      
      if (!isAdmin) {
        console.log(`❌ Acesso negado: ${req.userType || 'desconhecido'} tentou acessar rota admin`);
        return res.status(403).json({
          error: 'Acesso restrito a administradores',
          userType: req.userType || 'desconhecido',
          isAdmin: req.isAdmin || false
        });
      }
      
      console.log(`✅ Admin autorizado: ${req.userId || req.user?.id}`);
      console.log('🛂 [adminAuth] Chamando next()...');
      next();
    });
  } catch (error) {
    console.error('❌ [adminAuth] Erro:', error);
    return res.status(500).json({ error: 'Erro interno' });
  }
};