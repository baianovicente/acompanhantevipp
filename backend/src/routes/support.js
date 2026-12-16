const express = require('express');
const router = express.Router();
const db = require('../config/database');
const authMiddleware = require('../middleware/auth');
const adminMiddleware = require('../middleware/adminAuth');

// ============================================================
// ROTAS DO USUÁRIO
// ============================================================

// ✅ Buscar conversas do usuário
router.get('/conversations', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const conversations = await db.query(`
            SELECT 
                c.*,
                u.name as user_name,
                u.email as user_email,
                (
                    SELECT COUNT(*) 
                    FROM support_messages m 
                    WHERE m.conversation_id = c.id 
                    AND m.is_read = 0 
                    AND m.is_admin = 1
                ) as unread_count
            FROM support_conversations c
            LEFT JOIN users u ON c.user_id = u.id
            WHERE c.user_id = ?
            ORDER BY c.updated_at DESC
        `, [userId]);

        res.json({
            success: true,
            conversations: conversations || []
        });
    } catch (error) {
        console.error('❌ Erro ao buscar conversas:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Criar nova conversa
router.post('/conversations', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const { subject } = req.body;

        const result = await db.query(`
            INSERT INTO support_conversations (user_id, subject, status, created_at, updated_at)
            VALUES (?, ?, 'aberto', NOW(), NOW())
        `, [userId, subject || 'Suporte']);

        const insertId = result.insertId || result;
        
        const newConversation = await db.query(`
            SELECT * FROM support_conversations WHERE id = ?
        `, [insertId]);

        res.json({
            success: true,
            conversation: newConversation[0] || newConversation
        });
    } catch (error) {
        console.error('❌ Erro ao criar conversa:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Buscar mensagens da conversa (usuário)
router.get('/conversations/:id/messages', authMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;
        const userId = req.user.id;

        const conv = await db.query(
            'SELECT * FROM support_conversations WHERE id = ? AND user_id = ?',
            [conversationId, userId]
        );

        if (!conv || conv.length === 0) {
            return res.status(403).json({ 
                success: false, 
                error: 'Você não tem permissão para ver esta conversa' 
            });
        }

        const messages = await db.query(`
            SELECT 
                m.*,
                CASE 
                    WHEN m.is_admin = 1 THEN 'Suporte'
                    ELSE u.name
                END as sender_name
            FROM support_messages m
            LEFT JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ?
            ORDER BY m.created_at ASC
        `, [conversationId]);

        await db.query(`
            UPDATE support_messages 
            SET is_read = 1 
            WHERE conversation_id = ? AND is_admin = 1 AND is_read = 0
        `, [conversationId]);

        await db.query(`
            UPDATE support_conversations 
            SET unread_count = 0 
            WHERE id = ?
        `, [conversationId]);

        res.json({
            success: true,
            messages: messages || []
        });
    } catch (error) {
        console.error('❌ Erro ao buscar mensagens:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Enviar mensagem (usuário)
router.post('/conversations/:id/messages', authMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;
        const userId = req.user.id;
        const { message } = req.body;

        if (!message || message.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'Mensagem não pode ser vazia' 
            });
        }

        const conv = await db.query(
            'SELECT * FROM support_conversations WHERE id = ? AND user_id = ?',
            [conversationId, userId]
        );

        if (!conv || conv.length === 0) {
            return res.status(403).json({ 
                success: false, 
                error: 'Você não tem permissão para enviar nesta conversa' 
            });
        }

        const result = await db.query(`
            INSERT INTO support_messages (
                conversation_id, 
                sender_id, 
                message, 
                is_admin, 
                is_read, 
                created_at
            ) VALUES (?, ?, ?, 0, 0, NOW())
        `, [conversationId, userId, message.trim()]);

        await db.query(`
            UPDATE support_conversations 
            SET 
                last_message = ?,
                last_message_at = NOW(),
                updated_at = NOW(),
                status = CASE 
                    WHEN status = 'fechado' THEN 'aberto'
                    ELSE status 
                END,
                unread_count = unread_count + 1
            WHERE id = ?
        `, [message.trim(), conversationId]);

        const insertId = result.insertId || result;
        
        const newMessage = await db.query(`
            SELECT 
                m.*,
                u.name as sender_name
            FROM support_messages m
            LEFT JOIN users u ON m.sender_id = u.id
            WHERE m.id = ?
        `, [insertId]);

        res.json({
            success: true,
            message: newMessage[0] || newMessage
        });
    } catch (error) {
        console.error('❌ Erro ao enviar mensagem:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================================
// ROTAS DO ADMIN
// ============================================================

// ✅ Buscar todas as conversas (admin)
router.get('/admin/conversations', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { status, search, limit = 50, page = 1 } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '1=1';
        const params = [];

        if (status && status !== 'todos') {
            whereClause += ' AND c.status = ?';
            params.push(status);
        }

        if (search) {
            whereClause += ' AND (c.subject LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        const conversations = await db.query(`
            SELECT 
                c.*,
                u.name as user_name,
                u.email as user_email,
                (
                    SELECT COUNT(*) 
                    FROM support_messages m 
                    WHERE m.conversation_id = c.id 
                    AND m.is_read = 0 
                    AND m.is_admin = 0
                ) as unread_count
            FROM support_conversations c
            LEFT JOIN users u ON c.user_id = u.id
            WHERE ${whereClause}
            ORDER BY c.updated_at DESC
            LIMIT ? OFFSET ?
        `, [...params, parseInt(limit), parseInt(offset)]);

        res.json({
            success: true,
            conversations: conversations || []
        });
    } catch (error) {
        console.error('❌ Erro ao buscar conversas (admin):', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Buscar uma conversa específica (admin)
router.get('/admin/conversations/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;

        const conversation = await db.query(`
            SELECT 
                c.*,
                u.name as user_name,
                u.email as user_email,
                (
                    SELECT COUNT(*) 
                    FROM support_messages m 
                    WHERE m.conversation_id = c.id 
                    AND m.is_read = 0 
                    AND m.is_admin = 0
                ) as unread_count
            FROM support_conversations c
            LEFT JOIN users u ON c.user_id = u.id
            WHERE c.id = ?
        `, [conversationId]);

        if (!conversation || conversation.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Conversa não encontrada' 
            });
        }

        res.json({
            success: true,
            conversation: conversation[0]
        });
    } catch (error) {
        console.error('❌ Erro ao buscar conversa (admin):', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Buscar mensagens da conversa (admin)
router.get('/admin/conversations/:id/messages', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;

        const messages = await db.query(`
            SELECT 
                m.*,
                CASE 
                    WHEN m.is_admin = 1 THEN 'Suporte'
                    ELSE u.name
                END as sender_name
            FROM support_messages m
            LEFT JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ?
            ORDER BY m.created_at ASC
        `, [conversationId]);

        await db.query(`
            UPDATE support_messages 
            SET is_read = 1 
            WHERE conversation_id = ? AND is_admin = 0 AND is_read = 0
        `, [conversationId]);

        await db.query(`
            UPDATE support_conversations 
            SET unread_count = 0 
            WHERE id = ?
        `, [conversationId]);

        res.json({
            success: true,
            messages: messages || []
        });
    } catch (error) {
        console.error('❌ Erro ao buscar mensagens (admin):', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Enviar mensagem (admin)
router.post('/admin/conversations/:id/messages', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;
        const adminId = req.user.id;
        const { message } = req.body;

        if (!message || message.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'Mensagem não pode ser vazia' 
            });
        }

        const result = await db.query(`
            INSERT INTO support_messages (
                conversation_id, 
                sender_id, 
                message, 
                is_admin, 
                is_read, 
                created_at
            ) VALUES (?, ?, ?, 1, 0, NOW())
        `, [conversationId, adminId, message.trim()]);

        await db.query(`
            UPDATE support_conversations 
            SET 
                last_message = ?,
                last_message_at = NOW(),
                updated_at = NOW(),
                status = 'em_atendimento',
                unread_count = unread_count + 1
            WHERE id = ?
        `, [message.trim(), conversationId]);

        const insertId = result.insertId || result;
        
        const newMessage = await db.query(`
            SELECT 
                m.*,
                'Suporte' as sender_name
            FROM support_messages m
            WHERE m.id = ?
        `, [insertId]);

        res.json({
            success: true,
            message: newMessage[0] || newMessage
        });
    } catch (error) {
        console.error('❌ Erro ao enviar mensagem (admin):', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Atualizar status da conversa (admin)
router.put('/admin/conversations/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;
        const { status } = req.body;

        const validStatus = ['aberto', 'em_atendimento', 'resolvido', 'fechado'];
        if (!validStatus.includes(status)) {
            return res.status(400).json({ 
                success: false, 
                error: 'Status inválido' 
            });
        }

        await db.query(`
            UPDATE support_conversations 
            SET status = ?, updated_at = NOW() 
            WHERE id = ?
        `, [status, conversationId]);

        res.json({
            success: true,
            message: 'Status atualizado com sucesso'
        });
    } catch (error) {
        console.error('❌ Erro ao atualizar status:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ EXCLUIR CONVERSA (admin)
router.delete('/admin/conversations/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const conversationId = req.params.id;

        // ✅ VERIFICA SE A CONVERSA EXISTE
        const existing = await db.query(
            'SELECT * FROM support_conversations WHERE id = ?',
            [conversationId]
        );

        if (!existing || existing.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Conversa não encontrada' 
            });
        }

        // ✅ DELETA AS MENSAGENS PRIMEIRO (por causa da FK)
        await db.query(
            'DELETE FROM support_messages WHERE conversation_id = ?',
            [conversationId]
        );

        // ✅ DELETA A CONVERSA
        await db.query(
            'DELETE FROM support_conversations WHERE id = ?',
            [conversationId]
        );

        res.json({
            success: true,
            message: 'Conversa excluída com sucesso'
        });
    } catch (error) {
        console.error('❌ Erro ao excluir conversa:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Estatísticas (admin)
router.get('/admin/stats', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const stats = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'aberto' THEN 1 ELSE 0 END) as abertos,
                SUM(CASE WHEN status = 'em_atendimento' THEN 1 ELSE 0 END) as em_atendimento,
                SUM(CASE WHEN status = 'resolvido' THEN 1 ELSE 0 END) as resolvidos,
                SUM(CASE WHEN status = 'fechado' THEN 1 ELSE 0 END) as fechados,
                (
                    SELECT COUNT(*) 
                    FROM support_messages 
                    WHERE is_read = 0 AND is_admin = 0
                ) as total_unread
            FROM support_conversations
        `);

        res.json({
            success: true,
            data: stats[0] || stats || {
                total: 0,
                abertos: 0,
                em_atendimento: 0,
                resolvidos: 0,
                fechados: 0,
                total_unread: 0
            }
        });
    } catch (error) {
        console.error('❌ Erro ao buscar estatísticas:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;