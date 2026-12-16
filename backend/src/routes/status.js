const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');

console.log('✅ [STATS ROUTE] Carregando rotas de estatísticas...');

// ============================================================
// GET /my - Estatísticas do usuário logado
// ============================================================
router.get('/my', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📊 [STATS] Buscando estatísticas do usuário ${userId}`);

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }

        const profile = await query(
            'SELECT id, views, favorites_count FROM profiles WHERE user_id = ?',
            [userId]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Perfil não encontrado'
            });
        }

        const profileData = profile[0];

        res.json({
            success: true,
            data: {
                views: parseInt(profileData.views) || 0,
                favorites: parseInt(profileData.favorites_count) || 0,
                profileViews: parseInt(profileData.views) || 0,
                contacts: 0,
                earnings: 0,
                rating: 0,
                reviews: 0,
                lastWeek: {
                    views: 0,
                    favorites: 0
                }
            }
        });
    } catch (error) {
        console.error('❌ [STATS] Erro:', error);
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
        console.log(`📊 [STATS] Buscando estatísticas do perfil ${profileId}`);

        const profile = await query(
            'SELECT id, views, favorites_count FROM profiles WHERE id = ?',
            [profileId]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Perfil não encontrado'
            });
        }

        const profileData = profile[0];

        res.json({
            success: true,
            data: {
                views: parseInt(profileData.views) || 0,
                favorites: parseInt(profileData.favorites_count) || 0,
                profileViews: parseInt(profileData.views) || 0,
                contacts: 0,
                earnings: 0,
                rating: 0,
                reviews: 0,
                lastWeek: {
                    views: 0,
                    favorites: 0
                }
            },
            profile: {
                id: profileData.id
            }
        });
    } catch (error) {
        console.error('❌ [STATS] Erro:', error);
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