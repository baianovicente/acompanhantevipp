const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');

// ============================================================
// 🔍 LISTAR CONVERSAS - CORRIGIDO (UNREAD_COUNT CORRETO)
// ============================================================
router.get('/conversations', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const isAdmin = req.isAdmin;

    let conversations;
    
    if (isAdmin) {
      conversations = await query(`
        SELECT 
          c.*,
          DATE_FORMAT(c.last_message_at, '%Y-%m-%dT%T.000Z') as last_message_at_formatted,
          u1.id as user1_id,
          u1.email as user1_email,
          u1.user_type as user1_type,
          COALESCE(p1.display_name, u1.name, u1.email) as user1_name,
          p1.avatar as user1_avatar,
          u2.id as user2_id,
          u2.email as user2_email,
          u2.user_type as user2_type,
          COALESCE(p2.display_name, u2.name, u2.email) as user2_name,
          p2.avatar as user2_avatar,
          0 as unread_count,
          (SELECT sender_id FROM chat_messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as sender_id
        FROM chat_conversations c
        INNER JOIN users u1 ON c.participant1_id = u1.id
        LEFT JOIN profiles p1 ON u1.id = p1.user_id
        INNER JOIN users u2 ON c.participant2_id = u2.id
        LEFT JOIN profiles p2 ON u2.id = p2.user_id
        ORDER BY c.last_message_at DESC
      `);
    } else {
      conversations = await query(`
        SELECT 
          c.*,
          DATE_FORMAT(c.last_message_at, '%Y-%m-%dT%T.000Z') as last_message_at_formatted,
          u1.id as user1_id,
          u1.email as user1_email,
          u1.user_type as user1_type,
          COALESCE(p1.display_name, u1.name, u1.email) as user1_name,
          p1.avatar as user1_avatar,
          u2.id as user2_id,
          u2.email as user2_email,
          u2.user_type as user2_type,
          COALESCE(p2.display_name, u2.name, u2.email) as user2_name,
          p2.avatar as user2_avatar,
          -- 🔧 CORRIGIDO: Cada usuário vê o próprio unread_count
          CASE 
            WHEN c.participant1_id = ? THEN c.participant1_unread_count
            WHEN c.participant2_id = ? THEN c.participant2_unread_count
            ELSE 0
          END as unread_count,
          (SELECT sender_id FROM chat_messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as sender_id
        FROM chat_conversations c
        INNER JOIN users u1 ON c.participant1_id = u1.id
        LEFT JOIN profiles p1 ON u1.id = p1.user_id
        INNER JOIN users u2 ON c.participant2_id = u2.id
        LEFT JOIN profiles p2 ON u2.id = p2.user_id
        WHERE c.participant1_id = ? OR c.participant2_id = ?
        ORDER BY c.last_message_at DESC
      `, [userId, userId, userId, userId]);
    }

    const seen = new Set();
    const uniqueConversations = [];

    conversations.forEach(conv => {
      if (!conv.participant1_id || !conv.participant2_id || conv.participant1_id === conv.participant2_id) {
        return;
      }
      
      const key = [conv.participant1_id, conv.participant2_id].sort().join('_');
      
      if (!seen.has(key)) {
        seen.add(key);
        uniqueConversations.push(conv);
      }
    });

    const formattedConversations = uniqueConversations.map(conv => {
      let otherUser;
      
      if (isAdmin) {
        otherUser = {
          id: conv.user2_id || 'unknown',
          email: conv.user2_email,
          user_type: conv.user2_type,
          name: conv.user2_name || 'Usuário',
          avatar: conv.user2_avatar || '/images/avatars/default-avatar.svg'
        };
      } else {
        const isUser1 = conv.participant1_id === userId;
        if (isUser1) {
          otherUser = {
            id: conv.user2_id || 'unknown',
            email: conv.user2_email,
            user_type: conv.user2_type,
            name: conv.user2_name || 'Usuário',
            avatar: conv.user2_avatar || '/images/avatars/default-avatar.svg'
          };
        } else {
          otherUser = {
            id: conv.user1_id || 'unknown',
            email: conv.user1_email,
            user_type: conv.user1_type,
            name: conv.user1_name || 'Usuário',
            avatar: conv.user1_avatar || '/images/avatars/default-avatar.svg'
          };
        }
      }

      return {
        id: conv.id,
        other_user: otherUser,
        last_message: conv.last_message,
        last_message_at: conv.last_message_at_formatted || conv.last_message_at,
        unread_count: parseInt(conv.unread_count) || 0,
        is_blocked: conv.is_blocked === 1,
        sender_id: conv.sender_id || null
      };
    });

    res.json({ success: true, conversations: formattedConversations });
  } catch (error) {
    console.error('❌ Erro ao listar conversas:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// 📝 CRIAR NOVA CONVERSA
// ============================================================
router.post('/conversations', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const isAdmin = req.isAdmin;
    const { other_user_id } = req.body;

    if (!other_user_id) {
      return res.status(400).json({ 
        success: false, 
        error: 'ID do destinatário é obrigatório' 
      });
    }

    if (!isAdmin && userId === other_user_id) {
      return res.status(400).json({ 
        success: false, 
        error: 'Não é possível criar conversa consigo mesmo' 
      });
    }

    const receiverExists = await query(
      'SELECT id, name, user_type FROM users WHERE id = ?',
      [other_user_id]
    );

    if (receiverExists.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Usuário não encontrado' 
      });
    }

    let conversation = await query(
      `SELECT * FROM chat_conversations 
       WHERE (participant1_id = ? AND participant2_id = ?)
          OR (participant1_id = ? AND participant2_id = ?)`,
      [userId, other_user_id, other_user_id, userId]
    );

    if (conversation.length > 0) {
      const otherUser = await query(
        `SELECT 
          u.id,
          u.name,
          u.user_type,
          p.display_name,
          p.avatar
        FROM users u
        LEFT JOIN profiles p ON u.id = p.user_id
        WHERE u.id = ?`,
        [other_user_id]
      );

      const userData = otherUser[0] || { 
        id: other_user_id,
        name: 'Usuário',
        user_type: 'user',
        display_name: null,
        avatar: null
      };

      return res.json({
        success: true,
        conversation: {
          id: conversation[0].id,
          other_user: {
            id: userData.id,
            name: userData.display_name || userData.name || 'Usuário',
            avatar: userData.avatar || '/images/avatars/default-avatar.svg',
            online: false
          },
          last_message: conversation[0].last_message,
          last_message_at: conversation[0].last_message_at,
          unread_count: 0,
          sender_id: null
        }
      });
    }

    const result = await query(
      `INSERT INTO chat_conversations 
       (participant1_id, participant2_id, last_message_at, created_at, updated_at)
       VALUES (?, ?, NOW(), NOW(), NOW())`,
      [userId, other_user_id]
    );

    const otherUser = await query(
      `SELECT 
        u.id,
        u.name,
        u.user_type,
        p.display_name,
        p.avatar
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?`,
      [other_user_id]
    );

    const userData = otherUser[0] || { 
      id: other_user_id,
      name: 'Usuário',
      user_type: 'user',
      display_name: null,
      avatar: null
    };

    const conversationId = result.insertId;

    res.status(201).json({
      success: true,
      conversation: {
        id: conversationId,
        other_user: {
          id: userData.id,
          name: userData.display_name || userData.name || 'Usuário',
          avatar: userData.avatar || '/images/avatars/default-avatar.svg',
          online: false
        },
        last_message: null,
        last_message_at: null,
        unread_count: 0,
        sender_id: null
      }
    });
  } catch (error) {
    console.error('❌ Erro ao criar conversa:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================================
// 💬 BUSCAR MENSAGENS
// ============================================================
router.get('/messages/:userId', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const otherUserId = req.params.userId;
    const isAdmin = req.isAdmin;
    const { limit = 50, offset = 0 } = req.query;

    if (!isAdmin && userId === otherUserId) {
      return res.json({ success: true, messages: [], other_user: null });
    }

    let conversation = await query(
      `SELECT * FROM chat_conversations 
       WHERE (participant1_id = ? AND participant2_id = ?)
          OR (participant1_id = ? AND participant2_id = ?)`,
      [userId, otherUserId, otherUserId, userId]
    );

    if (conversation.length === 0) {
      const result = await query(
        `INSERT INTO chat_conversations 
         (participant1_id, participant2_id, last_message_at, created_at, updated_at)
         VALUES (?, ?, NOW(), NOW(), NOW())`,
        [userId, otherUserId]
      );
      conversation = await query(
        'SELECT * FROM chat_conversations WHERE id = ?',
        [result.insertId]
      );
    }

    const conversationId = conversation[0].id;

    const messages = await query(
      `SELECT 
        id,
        sender_id,
        receiver_id,
        COALESCE(message, '') as message,
        type,
        is_read,
        DATE_FORMAT(created_at, '%Y-%m-%dT%T.000Z') as created_at
      FROM chat_messages
      WHERE conversation_id = ? AND is_deleted = 0
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?`,
      [conversationId, parseInt(limit), parseInt(offset)]
    );

    const [otherUserInfo] = await query(
      `SELECT 
        u.id,
        u.name,
        u.email,
        u.user_type,
        p.display_name,
        p.avatar
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      WHERE u.id = ?`,
      [otherUserId]
    );

    const otherUser = otherUserInfo ? {
      id: otherUserInfo.id,
      name: otherUserInfo.display_name || otherUserInfo.name || otherUserInfo.email?.split('@')[0] || 'Usuário',
      email: otherUserInfo.email,
      user_type: otherUserInfo.user_type,
      avatar: otherUserInfo.avatar || '/images/avatars/default-avatar.svg'
    } : null;

    res.json({
      success: true,
      messages: messages.reverse(),
      conversation_id: conversationId,
      other_user: otherUser
    });
  } catch (error) {
    console.error('❌ Erro ao buscar mensagens:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// 📤 ENVIAR MENSAGEM
// ============================================================
router.post('/messages', auth, async (req, res) => {
  try {
    const senderId = req.userId;
    const isAdmin = req.isAdmin;
    const { receiver_id, message, type = 'text' } = req.body;

    if (!receiver_id) {
      return res.status(400).json({ success: false, error: 'ID do destinatário é obrigatório' });
    }

    if (!isAdmin && senderId === receiver_id) {
      return res.status(400).json({ success: false, error: 'Não é possível enviar mensagem para si mesmo' });
    }

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Mensagem não pode estar vazia' });
    }

    const receiverExists = await query(
      'SELECT id, user_type FROM users WHERE id = ?',
      [receiver_id]
    );

    if (receiverExists.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Destinatário não encontrado' 
      });
    }

    let conversation = await query(
      `SELECT * FROM chat_conversations 
       WHERE (participant1_id = ? AND participant2_id = ?)
          OR (participant1_id = ? AND participant2_id = ?)`,
      [senderId, receiver_id, receiver_id, senderId]
    );

    if (conversation.length === 0) {
      const result = await query(
        `INSERT INTO chat_conversations 
         (participant1_id, participant2_id, last_message_at, created_at, updated_at)
         VALUES (?, ?, NOW(), NOW(), NOW())`,
        [senderId, receiver_id]
      );
      conversation = await query(
        'SELECT * FROM chat_conversations WHERE id = ?',
        [result.insertId]
      );
    }

    const conversationId = conversation[0].id;

    const result = await query(
      `INSERT INTO chat_messages 
       (conversation_id, sender_id, receiver_id, message, type)
       VALUES (?, ?, ?, ?, ?)`,
      [conversationId, senderId, receiver_id, message.trim(), type]
    );

    const isParticipant1 = conversation[0].participant1_id === senderId;
    const unreadField = isParticipant1 ? 'participant2_unread_count' : 'participant1_unread_count';

    await query(
      `UPDATE chat_conversations 
       SET ${unreadField} = ${unreadField} + 1,
           last_message = ?,
           last_message_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [message.trim(), conversationId]
    );

    const newMessage = await query(
      `SELECT 
        id,
        sender_id,
        receiver_id,
        message,
        type,
        is_read,
        DATE_FORMAT(created_at, '%Y-%m-%dT%T.000Z') as created_at
      FROM chat_messages
      WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Mensagem enviada com sucesso!',
      data: newMessage[0]
    });
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// 👁️ MARCAR MENSAGENS COMO LIDAS
// ============================================================
router.patch('/read/:conversationId', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { conversationId } = req.params;

    const result = await query(
      `UPDATE chat_messages 
       SET is_read = 1, read_at = NOW()
       WHERE conversation_id = ? AND receiver_id = ? AND is_read = 0`,
      [conversationId, userId]
    );

    await query(
      `UPDATE chat_conversations 
       SET participant1_unread_count = CASE WHEN participant1_id = ? THEN 0 ELSE participant1_unread_count END,
           participant2_unread_count = CASE WHEN participant2_id = ? THEN 0 ELSE participant2_unread_count END
       WHERE id = ?`,
      [userId, userId, conversationId]
    );

    res.json({ 
      success: true, 
      message: 'Mensagens marcadas como lidas',
      affected: result.affectedRows
    });
  } catch (error) {
    console.error('❌ Erro ao marcar mensagens:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// 🗑️ EXCLUIR CONVERSA
// ============================================================
router.delete('/conversations/:conversationId', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { conversationId } = req.params;

    const conversation = await query(
      `SELECT * FROM chat_conversations 
       WHERE id = ? AND (participant1_id = ? OR participant2_id = ?)`,
      [conversationId, userId, userId]
    );

    if (conversation.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Conversa não encontrada' 
      });
    }

    await query(
      `DELETE FROM chat_messages WHERE conversation_id = ?`,
      [conversationId]
    );

    await query(
      `DELETE FROM chat_conversations WHERE id = ?`,
      [conversationId]
    );

    res.json({ 
      success: true, 
      message: 'Conversa excluída com sucesso!' 
    });
  } catch (error) {
    console.error('❌ Erro ao excluir conversa:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// 🗑️ LIMPAR TODAS AS MENSAGENS DE UMA CONVERSA
// ============================================================
router.delete('/messages/clear/:conversationId', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { conversationId } = req.params;

    const conversation = await query(
      `SELECT * FROM chat_conversations 
       WHERE id = ? AND (participant1_id = ? OR participant2_id = ?)`,
      [conversationId, userId, userId]
    );

    if (conversation.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Conversa não encontrada' 
      });
    }

    await query(
      `DELETE FROM chat_messages WHERE conversation_id = ?`,
      [conversationId]
    );

    await query(
      `UPDATE chat_conversations 
       SET last_message = NULL,
           last_message_at = NULL,
           participant1_unread_count = 0,
           participant2_unread_count = 0
       WHERE id = ?`,
      [conversationId]
    );

    res.json({ 
      success: true, 
      message: 'Todas as mensagens foram apagadas!' 
    });
  } catch (error) {
    console.error('❌ Erro ao limpar mensagens:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ============================================================
// 🧪 ROTA DE TESTE
// ============================================================
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Chat routes working!',
    endpoints: {
      get_conversations: 'GET /api/chat/conversations',
      post_conversations: 'POST /api/chat/conversations',
      get_messages: 'GET /api/chat/messages/:userId',
      post_messages: 'POST /api/chat/messages',
      patch_read: 'PATCH /api/chat/read/:conversationId',
      delete_conversation: 'DELETE /api/chat/conversations/:conversationId',
      clear_messages: 'DELETE /api/chat/messages/clear/:conversationId'
    }
  });
});

module.exports = router;