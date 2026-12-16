const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');

console.log('✅ [STATS ROUTE] Carregando rotas de estatísticas...');

// ============================================================
// GET /admin - Estatísticas para o admin (dashboard)
// ============================================================
router.get('/admin', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📊 [STATS ADMIN] Buscando estatísticas para admin ${userId}`);

        // Verificar se é admin
        const userCheck = await query(
            'SELECT user_type, is_admin FROM users WHERE id = ?',
            [userId]
        );

        if (!userCheck || userCheck.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Usuário não encontrado'
            });
        }

        const user = userCheck[0];
        if (user.user_type !== 'admin' && !user.is_admin) {
            return res.status(403).json({
                success: false,
                error: 'Acesso negado. Apenas administradores.'
            });
        }

        // Estatísticas do sistema
        const stats = {};

        // Total de usuários
        try {
            const result = await query('SELECT COUNT(*) as total FROM users');
            stats.totalUsers = result[0]?.total || 0;
        } catch (e) {
            stats.totalUsers = 0;
        }

        // Total de perfis
        try {
            const result = await query('SELECT COUNT(*) as total FROM profiles');
            stats.totalProfiles = result[0]?.total || 0;
        } catch (e) {
            stats.totalProfiles = 0;
        }

        // Acompanhantes
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM users WHERE user_type = 'acompanhante'"
            );
            stats.totalCompanions = result[0]?.total || 0;
        } catch (e) {
            stats.totalCompanions = 0;
        }

        // Clientes
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM users WHERE user_type = 'cliente'"
            );
            stats.totalClients = result[0]?.total || 0;
        } catch (e) {
            stats.totalClients = 0;
        }

        // Admins
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM users WHERE user_type = 'admin'"
            );
            stats.totalAdmins = result[0]?.total || 0;
        } catch (e) {
            stats.totalAdmins = 0;
        }

        // Usuários ativos
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM users WHERE is_active = 1"
            );
            stats.activeUsers = result[0]?.total || 0;
        } catch (e) {
            stats.activeUsers = 0;
        }

        // Usuários inativos
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM users WHERE is_active = 0"
            );
            stats.inactiveUsers = result[0]?.total || 0;
        } catch (e) {
            stats.inactiveUsers = 0;
        }

        // Total de mídias
        try {
            const result = await query('SELECT COUNT(*) as total FROM media');
            stats.totalMedia = result[0]?.total || 0;
        } catch (e) {
            stats.totalMedia = 0;
        }

        // Total de stories
        try {
            const result = await query('SELECT COUNT(*) as total FROM stories');
            stats.totalStories = result[0]?.total || 0;
        } catch (e) {
            stats.totalStories = 0;
        }

        // Total de favoritos
        try {
            const result = await query('SELECT COUNT(*) as total FROM favorites');
            stats.totalFavorites = result[0]?.total || 0;
        } catch (e) {
            stats.totalFavorites = 0;
        }

        // Total de visualizações
        try {
            const result = await query('SELECT COUNT(*) as total FROM profile_views');
            stats.totalViews = result[0]?.total || 0;
        } catch (e) {
            stats.totalViews = 0;
        }

        // Total de conversas
        try {
            const result = await query('SELECT COUNT(*) as total FROM support_conversations');
            stats.totalConversations = result[0]?.total || 0;
        } catch (e) {
            stats.totalConversations = 0;
        }

        // Conversas abertas
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM support_conversations WHERE status = 'open'"
            );
            stats.openConversations = result[0]?.total || 0;
        } catch (e) {
            stats.openConversations = 0;
        }

        // Conversas resolvidas
        try {
            const result = await query(
                "SELECT COUNT(*) as total FROM support_conversations WHERE status = 'resolved'"
            );
            stats.resolvedConversations = result[0]?.total || 0;
        } catch (e) {
            stats.resolvedConversations = 0;
        }

        res.json({
            success: true,
            data: stats
        });

    } catch (error) {
        console.error('❌ [STATS ADMIN] Erro:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================================
// GET /my - Estatísticas do usuário logado
// ============================================================
router.get('/my', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📊 [STATS MY] Buscando estatísticas do usuário ${userId}`);

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }

        // Buscar o perfil do usuário
        const profile = await query(
            'SELECT id, display_name FROM profiles WHERE user_id = ?',
            [userId]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Perfil não encontrado'
            });
        }

        const profileId = profile[0].id;

        // Estatísticas do perfil
        const stats = {
            profileId: profileId,
            displayName: profile[0].display_name
        };

        // Contar favoritos
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM favorites WHERE profile_id = ?',
                [profileId]
            );
            stats.favorites = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.favorites = 0;
        }

        // Contar visualizações
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM profile_views WHERE profile_id = ?',
                [profileId]
            );
            stats.views = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.views = 0;
        }

        // Contar mídias
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM media WHERE profile_id = ?',
                [profileId]
            );
            stats.mediaCount = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.mediaCount = 0;
        }

        // Contar stories
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM stories WHERE profile_id = ?',
                [profileId]
            );
            stats.storiesCount = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.storiesCount = 0;
        }

        res.json({
            success: true,
            data: stats
        });

    } catch (error) {
        console.error('❌ [STATS MY] Erro:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================================
// GET /profile/:profileId - Estatísticas de um perfil específico
// ============================================================
router.get('/profile/:profileId', async (req, res) => {
    try {
        const { profileId } = req.params;
        console.log(`📊 [STATS PROFILE] Buscando estatísticas do perfil ${profileId}`);

        // Verificar se o perfil existe
        const profile = await query(
            'SELECT id, display_name FROM profiles WHERE id = ?',
            [profileId]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Perfil não encontrado'
            });
        }

        const stats = {
            profileId: profileId,
            displayName: profile[0].display_name
        };

        // Contar favoritos
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM favorites WHERE profile_id = ?',
                [profileId]
            );
            stats.favorites = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.favorites = 0;
        }

        // Contar visualizações
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM profile_views WHERE profile_id = ?',
                [profileId]
            );
            stats.views = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.views = 0;
        }

        // Contar mídias
        try {
            const result = await query(
                'SELECT COUNT(*) as count FROM media WHERE profile_id = ?',
                [profileId]
            );
            stats.mediaCount = parseInt(result[0]?.count) || 0;
        } catch (e) {
            stats.mediaCount = 0;
        }

        res.json({
            success: true,
            data: stats
        });

    } catch (error) {
        console.error('❌ [STATS PROFILE] Erro:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================================
// GET / - Status do sistema
// ============================================================
router.get('/', async (req, res) => {
    try {
        res.json({
            success: true,
            status: 'online',
            message: 'API de estatísticas funcionando'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

console.log('✅ [STATS ROUTE] Rotas de estatísticas carregadas com sucesso!');

module.exports = router;