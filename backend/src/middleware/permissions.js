const db = require('../config/database');

// Verificar se é admin
const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Acesso restrito a administradores'
    });
  }
  next();
};

// Verificar se é cliente ou admin (pode contratar)
const canContract = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Faça login para continuar'
    });
  }
  
  if (req.user.user_type !== 'cliente' && req.user.user_type !== 'acompanhante') {
    return res.status(403).json({
      success: false,
      message: 'Apenas clientes e acompanhantes podem contratar'
    });
  }
  next();
};

// Verificar se pode interagir (comentar, avaliar, favoritar)
const canInteract = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Faça login para continuar'
    });
  }
  
  if (req.user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Administradores não podem interagir como usuários'
    });
  }
  next();
};

module.exports = {
  isAdmin,
  canContract,
  canInteract
};
