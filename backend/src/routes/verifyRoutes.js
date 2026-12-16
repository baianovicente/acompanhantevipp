const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { query } = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

console.log('✅ [VERIFY ROUTE] Carregando rotas de verificação...');

// ============================================================
// CONFIGURAÇÃO DO UPLOAD DE SELFIE
// ============================================================
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../../public/uploads/verifications');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `selfie-${req.userId}-${uniqueSuffix}${ext}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas imagens são permitidas'));
        }
    }
});

// ============================================================
// GET /status - Verificar status de verificação do usuário
// ============================================================
router.get('/status', auth, async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📡 [VERIFY] Verificando status para usuário: ${userId}`);

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }

        // Buscar dados do usuário
        const users = await query(
            `SELECT id, is_verified, created_at FROM users WHERE id = ?`,
            [userId]
        );

        if (!users || users.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Usuário não encontrado'
            });
        }

        const userData = users[0];
        const isVerified = userData.is_verified === 1;

        // Buscar dados do perfil
        let isHighlight = false;
        let hasActiveBanner = false;
        
        try {
            const profiles = await query(
                `SELECT is_highlight, banner_active FROM profiles WHERE user_id = ?`,
                [userId]
            );
            if (profiles && profiles.length > 0) {
                isHighlight = profiles[0].is_highlight === 1;
                hasActiveBanner = profiles[0].banner_active === 1;
            }
        } catch (profileError) {
            console.log('⚠️ [VERIFY] Erro ao buscar perfil:', profileError.message);
        }

        res.json({
            is_verified: isVerified,
            status: isVerified ? 'approved' : 'not_submitted',
            submitted_at: null,
            reviewed_at: null,
            rejection_reason: null,
            verified_at: isVerified ? userData.created_at : null,
            selfie_url: null,
            is_highlight: isHighlight,
            has_active_banner: hasActiveBanner
        });

    } catch (error) {
        console.error('❌ [VERIFY] Erro ao verificar status:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao verificar status',
            details: error.message
        });
    }
});

// ============================================================
// POST /submit - Enviar selfie para verificação
// ============================================================
router.post('/submit', auth, upload.single('selfie'), async (req, res) => {
    try {
        const userId = req.userId || req.user?.id;
        console.log(`📡 [VERIFY] Recebendo selfie para usuário: ${userId}`);

        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Usuário não autenticado'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'Nenhuma imagem enviada'
            });
        }

        // Verificar se o usuário existe
        const existing = await query(
            `SELECT id, is_verified FROM users WHERE id = ?`,
            [userId]
        );

        if (!existing || existing.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Usuário não encontrado'
            });
        }

        if (existing[0].is_verified === 1) {
            return res.status(400).json({
                success: false,
                error: 'Usuário já está verificado'
            });
        }

        const selfieUrl = `/uploads/verifications/${req.file.filename}`;

        // Atualizar usuário - marcar como verificado
        await query(
            `UPDATE users SET is_verified = 1 WHERE id = ?`,
            [userId]
        );

        // Atualizar perfil também
        try {
            await query(
                `UPDATE profiles SET is_verified = 1 WHERE user_id = ?`,
                [userId]
            );
        } catch (profileError) {
            console.log('⚠️ [VERIFY] Erro ao atualizar perfil:', profileError.message);
        }

        console.log(`✅ [VERIFY] Usuário ${userId} verificado com sucesso!`);

        res.json({
            success: true,
            message: 'Selfie enviada com sucesso! Aguarde a análise.',
            data: {
                url: selfieUrl,
                status: 'pending',
                userId: userId
            }
        });

    } catch (error) {
        console.error('❌ [VERIFY] Erro ao enviar selfie:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao enviar selfie',
            details: error.message
        });
    }
});

console.log('✅ [VERIFY ROUTE] Rotas de verificação carregadas com sucesso!');

module.exports = router;