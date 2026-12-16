const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Notification {
  // ============================================================
  // CRIAR NOTIFICAÇÃO
  // ============================================================
  static async create(data) {
    const id = data.id || uuidv4();
    
    const sql = `
      INSERT INTO notifications (
        id, user_id, type, title, message, 
        link, icon, is_read, metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    const params = [
      id,
      data.userId || data.user_id,
      data.type || 'info',
      data.title || 'Notificação',
      data.message || '',
      data.link || null,
      data.icon || null,
      data.isRead || data.is_read || 0,
      data.metadata ? JSON.stringify(data.metadata) : null
    ];

    const result = await query(sql, params);
    return result.insertId || id;
  }

  // ============================================================
  // CRIAR MÚLTIPLAS NOTIFICAÇÕES (PARA ENVIO EM MASSA)
  // ============================================================
  static async createMany(notifications) {
    if (!notifications || notifications.length === 0) {
      return { success: true, count: 0 };
    }
    
    // Criar uma query para cada notificação individualmente
    // Isso evita problemas com a contagem de colunas
    let successCount = 0;
    let errors = [];
    
    for (const n of notifications) {
      try {
        await this.create({
          userId: n.userId || n.user_id,
          type: n.type || 'info',
          title: n.title || 'Notificação',
          message: n.message || '',
          link: n.link || null,
          icon: n.icon || null,
          isRead: n.isRead || n.is_read || 0,
          metadata: n.metadata || null
        });
        successCount++;
      } catch (error) {
        errors.push(error);
        console.error('❌ Erro ao criar notificação individual:', error);
      }
    }
    
    return { 
      success: true, 
      count: successCount,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  // ============================================================
  // BUSCAR POR ID
  // ============================================================
  static async findById(id) {
    const sql = `
      SELECT n.*,
        DATE_FORMAT(n.created_at, '%d/%m/%Y %H:%i') as formatted_date,
        DATE_FORMAT(n.created_at, '%H:%i') as time_only,
        CASE 
          WHEN n.is_read = 0 THEN 'unread'
          ELSE 'read'
        END as status
      FROM notifications n
      WHERE n.id = ?
    `;
    const result = await query(sql, [id]);
    return result && result[0] ? result[0] : null;
  }

  // ============================================================
  // BUSCAR NOTIFICAÇÕES DO USUÁRIO
  // ============================================================
  static async findByUser(userId, options = {}) {
    const { page = 1, limit = 20, type = null, isRead = null } = options;
    const offset = (page - 1) * limit;
    
    let whereClause = 'n.user_id = ?';
    let params = [userId];
    
    if (type) {
      whereClause += ' AND n.type = ?';
      params.push(type);
    }
    
    if (isRead !== null) {
      whereClause += ' AND n.is_read = ?';
      params.push(isRead);
    }
    
    const countResult = await query(
      `SELECT COUNT(*) as total FROM notifications n WHERE ${whereClause}`,
      params
    );
    const total = countResult && countResult[0] ? parseInt(countResult[0].total) : 0;
    
    const rows = await query(
      `SELECT n.*,
        DATE_FORMAT(n.created_at, '%d/%m/%Y %H:%i') as formatted_date,
        DATE_FORMAT(n.created_at, '%H:%i') as time_only,
        CASE 
          WHEN n.is_read = 0 THEN 'unread'
          ELSE 'read'
        END as status
      FROM notifications n
      WHERE ${whereClause}
      ORDER BY n.created_at DESC
      LIMIT ? OFFSET ?
    `,
      [...params, parseInt(limit), parseInt(offset)]
    );
    
    return {
      notifications: rows || [],
      total: total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    };
  }

  // ============================================================
  // CONTAR NÃO LIDAS
  // ============================================================
  static async countUnread(userId) {
    const sql = `
      SELECT COUNT(*) as count 
      FROM notifications 
      WHERE user_id = ? AND is_read = 0
    `;
    const result = await query(sql, [userId]);
    return result && result[0] ? parseInt(result[0].count) : 0;
  }

  // ============================================================
  // MARCAR COMO LIDA
  // ============================================================
  static async markAsRead(id, userId) {
    const sql = `
      UPDATE notifications 
      SET is_read = 1, updated_at = NOW()
      WHERE id = ? AND user_id = ?
    `;
    await query(sql, [id, userId]);
  }

  // ============================================================
  // MARCAR TODAS COMO LIDAS
  // ============================================================
  static async markAllAsRead(userId) {
    const sql = `
      UPDATE notifications 
      SET is_read = 1, updated_at = NOW()
      WHERE user_id = ? AND is_read = 0
    `;
    await query(sql, [userId]);
  }

  // ============================================================
  // DELETAR NOTIFICAÇÃO
  // ============================================================
  static async delete(id, userId) {
    const sql = 'DELETE FROM notifications WHERE id = ? AND user_id = ?';
    await query(sql, [id, userId]);
  }

  // ============================================================
  // DELETAR TODAS DO USUÁRIO
  // ============================================================
  static async deleteAll(userId) {
    const sql = 'DELETE FROM notifications WHERE user_id = ?';
    await query(sql, [userId]);
  }

  // ============================================================
  // NOTIFICAÇÕES RECENTES
  // ============================================================
  static async getRecent(userId, limit = 5) {
    const sql = `
      SELECT n.*,
        DATE_FORMAT(n.created_at, '%d/%m/%Y %H:%i') as formatted_date,
        DATE_FORMAT(n.created_at, '%H:%i') as time_only,
        CASE 
          WHEN n.is_read = 0 THEN 'unread'
          ELSE 'read'
        END as status
      FROM notifications n
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT ?
    `;
    const result = await query(sql, [userId, limit]);
    return result || [];
  }
}

module.exports = Notification;