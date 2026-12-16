const Notification = require('../models/Notification');
const notificationService = require('../services/notificationService');
const { query } = require('../config/database');

// ============================================================
// 1. LISTAR NOTIFICAÇÕES DO USUÁRIO
// ============================================================
exports.list = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;
    const { page = 1, limit = 20, type = null, isRead = null } = req.query;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    const result = await Notification.findByUser(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      type: type,
      isRead: isRead !== null ? parseInt(isRead) : null
    });

    const unreadCount = await Notification.countUnread(userId);

    res.json({
      success: true,
      data: {
        ...result,
        unread_count: unreadCount
      }
    });

  } catch (error) {
    console.error('❌ Erro ao listar notificações:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao listar notificações',
      error: error.message 
    });
  }
};

// ============================================================
// 2. BUSCAR NOTIFICAÇÕES RECENTES
// ============================================================
exports.getRecent = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;
    const { limit = 5 } = req.query;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    const notifications = await Notification.getRecent(userId, parseInt(limit));
    const unreadCount = await Notification.countUnread(userId);

    res.json({
      success: true,
      data: {
        notifications: notifications,
        unread_count: unreadCount
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar notificações recentes:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar notificações recentes',
      error: error.message 
    });
  }
};

// ============================================================
// 3. BUSCAR UMA NOTIFICAÇÃO
// ============================================================
exports.getById = async function(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    const notification = await Notification.findById(id);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: 'Notificação não encontrada' 
      });
    }

    if (notification.user_id !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Acesso negado' 
      });
    }

    res.json({
      success: true,
      data: notification
    });

  } catch (error) {
    console.error('❌ Erro ao buscar notificação:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar notificação',
      error: error.message 
    });
  }
};

// ============================================================
// 4. MARCAR COMO LIDA
// ============================================================
exports.markAsRead = async function(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    await Notification.markAsRead(id, userId);

    const unreadCount = await Notification.countUnread(userId);

    res.json({
      success: true,
      message: 'Notificação marcada como lida',
      data: { unread_count: unreadCount }
    });

  } catch (error) {
    console.error('❌ Erro ao marcar notificação como lida:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao marcar notificação como lida',
      error: error.message 
    });
  }
};

// ============================================================
// 5. MARCAR TODAS COMO LIDAS
// ============================================================
exports.markAllAsRead = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    await Notification.markAllAsRead(userId);

    res.json({
      success: true,
      message: 'Todas as notificações marcadas como lidas'
    });

  } catch (error) {
    console.error('❌ Erro ao marcar todas como lidas:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao marcar todas como lidas',
      error: error.message 
    });
  }
};

// ============================================================
// 6. DELETAR NOTIFICAÇÃO
// ============================================================
exports.delete = async function(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId || req.user?.id;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuário não autenticado' 
      });
    }

    await Notification.delete(id, userId);

    res.json({
      success: true,
      message: 'Notificação deletada com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao deletar notificação:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao deletar notificação',
      error: error.message 
    });
  }
};

// ============================================================
// 7. ESTATÍSTICAS (ADMIN)
// ============================================================
exports.getStats = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;

    const userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    
    if (!user || user.user_type !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Acesso negado. Apenas administradores.' 
      });
    }

    const stats = await query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread,
        SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as read,
        type,
        COUNT(*) as count_by_type
      FROM notifications
      GROUP BY type
    `);

    const dailyStats = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM notifications
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);

    res.json({
      success: true,
      data: {
        stats: stats || [],
        daily: dailyStats || []
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao buscar estatísticas',
      error: error.message 
    });
  }
};

// ============================================================
// 8. NOTIFICAÇÃO DE TESTE (ADMIN) - CORRIGIDO
// ============================================================
exports.sendTest = async function(req, res) {
  try {
    const userId = req.userId || req.user?.id;

    // Verificar se é admin
    const userResult = await query('SELECT user_type, is_admin FROM users WHERE id = ?', [userId]);
    const user = userResult && userResult[0] ? userResult[0] : null;
    
    if (!user || (user.user_type !== 'admin' && user.is_admin !== 1)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Acesso negado. Apenas administradores.' 
      });
    }

    const { targetUserId, title, message, type = 'info', link = null } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros inválidos. Necessário: title, message'
      });
    }

    // Se targetUserId for 'all', enviar para todos os usuários ativos
    if (targetUserId === 'all') {
      // Buscar todos os usuários ativos
      const users = await query('SELECT id FROM users WHERE is_active = 1');
      
      if (!users || users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Nenhum usuário ativo encontrado'
        });
      }

      // Criar notificações para todos
      const notifications = users.map(u => ({
        userId: u.id,
        type: type || 'info',
        title: title,
        message: message,
        link: link || '/dashboard',
        icon: '🔔',
        isRead: 0,
        metadata: { source: 'admin_broadcast', sent_by: userId }
      }));

      await Notification.createMany(notifications);

      return res.json({
        success: true,
        message: `Notificação enviada com sucesso para ${users.length} usuários!`,
        data: { total: users.length }
      });
    }

    // Enviar para um usuário específico
    // Verificar se o usuário existe
    const targetUser = await query('SELECT id FROM users WHERE id = ? AND is_active = 1', [targetUserId]);
    if (!targetUser || targetUser.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Usuário alvo não encontrado ou inativo'
      });
    }

    await Notification.create({
      userId: targetUserId,
      type: type || 'info',
      title: title,
      message: message,
      link: link || '/dashboard',
      icon: '🔔',
      isRead: 0,
      metadata: { source: 'admin_test', sent_by: userId }
    });

    res.json({
      success: true,
      message: 'Notificação enviada com sucesso!'
    });

  } catch (error) {
    console.error('❌ Erro ao enviar notificação:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao enviar notificação',
      error: error.message 
    });
  }
};