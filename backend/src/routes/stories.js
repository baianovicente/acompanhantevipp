const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const auth = require('../middleware/auth');
const fs = require('fs');
const path = require('path');

console.log('✅ [STORIES ROUTE] Carregando rotas de stories...');

const deleteExpiredStories = async () => {
    try {
        const expiredStories = await query(
            `SELECT id, media_url FROM stories 
            WHERE expires_at <= NOW() 
            AND status = 'active'`
        );

        if (expiredStories.length === 0) {
            return;
        }

        console.log(`📸 ${expiredStories.length} stories expirados encontrados`);

        for (const story of expiredStories) {
            try {
                if (story.media_url) {
                    const filename = story.media_url.split('/').pop();
                    const filePath = path.join(__dirname, '..', '..', 'uploads', 'stories', filename);
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                        console.log(`🗑️ Arquivo deletado: ${filePath}`);
                    }
                }
                await query('DELETE FROM stories WHERE id = ?', [story.id]);
                console.log(`🗑️ Story ${story.id} deletado`);
            } catch (err) {
                console.error(`❌ Erro ao deletar story ${story.id}:`, err);
            }
        }
        console.log(`✅ ${expiredStories.length} stories expirados deletados`);
    } catch (error) {
        console.error('❌ Erro ao deletar stories expirados:', error);
    }
};

const formatProfilePhoto = (avatar) => {
    if (!avatar) {
        return '/images/avatars/default-avatar.svg';
    }
    
    // CORRIGIR URL DO AVATAR
    if (avatar) {
        avatar = avatar.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
        avatar = avatar.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
    }
    
    if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
        return avatar;
    }
    
    if (avatar.startsWith('/uploads')) {
        return avatar;
    }
    
    return `/uploads/avatars/${avatar}`;
};

router.get('/feed', async (req, res) => {
    try {
        console.log('📸 [GET /feed] Buscando stories...');

        const stories = await query(
            `SELECT 
                s.*,
                p.display_name,
                p.avatar,
                u.plan,
                DATE_FORMAT(s.created_at, '%d/%m/%Y %H:%i') as formatted_date
            FROM stories s
            LEFT JOIN profiles p ON s.profile_id = p.id
            LEFT JOIN users u ON p.user_id = u.id
            WHERE s.status = 'active' 
            AND s.expires_at > NOW()
            AND u.plan IN ('essencial', 'vip', 'premium', 'gold')
            ORDER BY s.created_at DESC
            LIMIT 50`,
            []
        );

        console.log(`📸 [GET /feed] ${stories.length} stories encontrados`);

        if (stories.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const formattedStories = stories.map(story => {
            // CORRIGIR URL DO AVATAR
            let avatar = story.avatar || '';
            avatar = avatar.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
            avatar = avatar.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
            
            const profilePhoto = formatProfilePhoto(avatar);
            
            // CORRIGIR URL DA MÍDIA
            let mediaUrl = story.media_url || '';
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');

            return {
                id: story.id,
                profile_id: story.profile_id,
                media_url: mediaUrl,
                media_type: story.media_type || 'image',
                caption: story.caption || '',
                created_at: story.created_at,
                expires_at: story.expires_at,
                views: story.views || 0,
                formatted_date: story.formatted_date,
                display_name: story.display_name || 'Usuário',
                profile_name: story.display_name || 'Usuário',
                avatar: profilePhoto,
                profile_avatar: profilePhoto,
                plan: story.plan || 'free'
            };
        });

        console.log(`✅ [GET /feed] ${formattedStories.length} stories retornados`);
        res.json({ success: true, data: formattedStories });
    } catch (error) {
        console.error('❌ [GET /feed] Erro:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao buscar stories do feed',
            details: error.message
        });
    }
});

router.get('/user/:profileId', async (req, res) => {
    try {
        const { profileId } = req.params;
        console.log(`📸 [GET /user] Buscando stories do perfil ${profileId}`);

        const profileData = await query(
            'SELECT p.display_name, p.avatar, u.plan FROM profiles p LEFT JOIN users u ON p.user_id = u.id WHERE p.id = ?',
            [profileId]
        );

        const profileInfo = profileData.length > 0 ? profileData[0] : { 
            display_name: 'Usuário', 
            avatar: null,
            plan: 'free'
        };

        const plan = profileInfo.plan || 'free';
        if (plan === 'free') {
            console.log(`📸 [GET /user] Perfil ${profileId} é FREE, retornando vazio`);
            return res.json({ success: true, data: [], user: profileInfo });
        }

        const stories = await query(
            `SELECT 
                s.*,
                DATE_FORMAT(s.created_at, '%d/%m/%Y %H:%i') as formatted_date
            FROM stories s
            WHERE s.profile_id = ? 
            AND s.status = 'active'
            AND s.expires_at > NOW()
            ORDER BY s.created_at DESC`,
            [profileId]
        );

        let avatar = profileInfo.avatar || '';
        avatar = avatar.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
        avatar = avatar.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
        
        const profilePhoto = formatProfilePhoto(avatar);

        const formattedStories = stories.map(story => {
            let mediaUrl = story.media_url || '';
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
            
            return {
                ...story,
                media_url: mediaUrl,
                display_name: profileInfo.display_name || 'Usuário',
                profile_name: profileInfo.display_name || 'Usuário',
                avatar: profilePhoto,
                profile_avatar: profilePhoto
            };
        });

        console.log(`✅ [GET /user] ${formattedStories.length} stories retornados`);
        res.json({
            success: true,
            data: formattedStories,
            user: {
                display_name: profileInfo.display_name || 'Usuário',
                avatar: profilePhoto
            }
        });
    } catch (error) {
        console.error('❌ [GET /user] Erro:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao buscar stories do usuário',
            details: error.message
        });
    }
});

router.get('/my', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📸 [GET /my] Buscando stories para usuário: ${userId}`);

        if (!userId) {
            return res.status(401).json({ 
                success: false, 
                error: 'Usuário não autenticado' 
            });
        }

        const profile = await query(
            'SELECT p.id, p.display_name, p.avatar, u.plan FROM profiles p LEFT JOIN users u ON p.user_id = u.id WHERE p.user_id = ?',
            [userId]
        );

        if (profile.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const profileId = profile[0].id;
        const profileData = profile[0];

        const stories = await query(
            `SELECT 
                s.*,
                DATE_FORMAT(s.created_at, '%d/%m/%Y %H:%i') as formatted_date
            FROM stories s
            WHERE s.profile_id = ? 
            AND s.status = 'active'
            AND s.expires_at > NOW()
            ORDER BY s.created_at DESC`,
            [profileId]
        );

        let avatar = profileData.avatar || '';
        avatar = avatar.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
        avatar = avatar.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
        
        const profilePhoto = formatProfilePhoto(avatar);

        const formattedStories = stories.map(story => {
            let mediaUrl = story.media_url || '';
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5001/g, 'https://acompanhantevipp.com');
            mediaUrl = mediaUrl.replace(/http:\/\/localhost:5002/g, 'https://acompanhantevipp.com');
            
            return {
                ...story,
                media_url: mediaUrl,
                display_name: profileData.display_name || 'Usuário',
                profile_name: profileData.display_name || 'Usuário',
                avatar: profilePhoto,
                profile_avatar: profilePhoto
            };
        });

        console.log(`✅ [GET /my] ${formattedStories.length} stories retornados`);
        res.json({ success: true, data: formattedStories });
    } catch (error) {
        console.error('❌ [GET /my] Erro:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao buscar stories',
            details: error.message
        });
    }
});

router.post('/create', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        const { media_url, media_type, caption } = req.body;

        console.log(`📸 [POST /create] Criando story para usuário: ${userId}`);

        if (!userId) {
            return res.status(401).json({ 
                success: false, 
                error: 'Usuário não autenticado' 
            });
        }

        if (!media_url) {
            return res.status(400).json({ success: false, error: 'URL da mídia é obrigatória' });
        }

        const profile = await query(
            'SELECT id FROM profiles WHERE user_id = ?',
            [userId]
        );

        if (profile.length === 0) {
            return res.status(404).json({ success: false, error: 'Perfil não encontrado' });
        }

        const profileId = profile[0].id;

        const userPlan = await query(
            'SELECT plan FROM users WHERE id = ?',
            [userId]
        );

        const plan = userPlan[0]?.plan || 'free';
        
        if (plan === 'free') {
            return res.status(400).json({
                success: false,
                error: 'Stories disponíveis apenas para planos Essencial, VIP e Premium!'
            });
        }

        await query(
            `INSERT INTO stories 
            (id, profile_id, media_url, media_type, caption, status, expires_at, created_at)
            VALUES (UUID(), ?, ?, ?, ?, 'active', DATE_ADD(NOW(), INTERVAL 24 HOUR), NOW())`,
            [profileId, media_url, media_type || 'image', caption || '📸 Novo story!']
        );

        console.log('✅ [POST /create] Story criado com sucesso!');
        res.json({ 
            success: true, 
            message: 'Story criado com sucesso!'
        });
    } catch (error) {
        console.error('❌ [POST /create] Erro:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao criar story',
            details: error.message
        });
    }
});

router.delete('/:id', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        const { id } = req.params;

        console.log(`🗑️ [DELETE] Deletando story ${id}`);

        if (!userId) {
            return res.status(401).json({ 
                success: false, 
                error: 'Usuário não autenticado' 
            });
        }

        const profile = await query(
            'SELECT id FROM profiles WHERE user_id = ?',
            [userId]
        );

        if (profile.length === 0) {
            return res.status(404).json({ success: false, error: 'Perfil não encontrado' });
        }

        const profileId = profile[0].id;

        const story = await query(
            'SELECT id, media_url FROM stories WHERE id = ? AND profile_id = ?',
            [id, profileId]
        );

        if (story.length === 0) {
            return res.status(404).json({ success: false, error: 'Story não encontrado' });
        }

        if (story[0].media_url) {
            try {
                const filename = story[0].media_url.split('/').pop();
                const filePath = path.join(__dirname, '..', '..', 'uploads', 'stories', filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`🗑️ [DELETE] Arquivo deletado: ${filePath}`);
                }
            } catch (err) {
                console.error('❌ [DELETE] Erro ao deletar arquivo:', err);
            }
        }

        await query('DELETE FROM stories WHERE id = ? AND profile_id = ?', [id, profileId]);
        console.log('✅ [DELETE] Story deletado permanentemente');
        res.json({ success: true, message: 'Story deletado com sucesso!' });
    } catch (error) {
        console.error('❌ [DELETE] Erro:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao deletar story',
            details: error.message
        });
    }
});

router.post('/cleanup', auth, async (req, res) => {
    try {
        const isAdmin = req.isAdmin || req.user?.isAdmin;
        
        if (!isAdmin) {
            return res.status(403).json({
                success: false,
                error: 'Acesso negado. Apenas administradores podem limpar stories.'
            });
        }

        console.log('🧹 [ADMIN] Limpando stories expirados...');
        await deleteExpiredStories();
        
        res.json({
            success: true,
            message: 'Stories expirados limpos com sucesso!'
        });
    } catch (error) {
        console.error('❌ [ADMIN] Erro ao limpar stories:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao limpar stories expirados'
        });
    }
});

console.log('✅ [STORIES ROUTE] Rotas de stories carregadas com sucesso!');
console.log('⚠️  [STORIES ROUTE] Limpeza automática DESATIVADA. Use /admin/cleanup manualmente.');

module.exports = router;