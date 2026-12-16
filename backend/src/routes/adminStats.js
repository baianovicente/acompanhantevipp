const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const { query } = require('../config/database');

// ============================================================
// GET /api/admin/stats - Estatísticas do dashboard
// ============================================================
router.get('/', adminAuth, async function(req, res) {
  try {
    console.log('📊 [ADMIN STATS] Buscando estatísticas...');

    // Total de usuários
    var totalUsers = 0;
    try {
      var usersResult = await query('SELECT COUNT(*) as total FROM users');
      if (usersResult && Array.isArray(usersResult) && usersResult.length > 0) {
        totalUsers = parseInt(usersResult[0].total) || 0;
      }
    } catch (e) {
      console.log('⚠️ Erro ao buscar usuários:', e.message);
    }

    // Total de perfis
    var totalProfiles = 0;
    try {
      var profilesResult = await query('SELECT COUNT(*) as total FROM profiles');
      if (profilesResult && Array.isArray(profilesResult) && profilesResult.length > 0) {
        totalProfiles = parseInt(profilesResult[0].total) || 0;
      }
    } catch (e) {
      console.log('⚠️ Erro ao buscar perfis:', e.message);
    }

    // Banners ativos
    var activeBanners = 0;
    try {
      var bannersResult = await query('SELECT COUNT(*) as total FROM profiles WHERE banner_active = true');
      if (bannersResult && Array.isArray(bannersResult) && bannersResult.length > 0) {
        activeBanners = parseInt(bannersResult[0].total) || 0;
      }
    } catch (e) {
      console.log('⚠️ Erro ao buscar banners:', e.message);
    }

    console.log('📊 [ADMIN STATS] Resultados:', { totalUsers, totalProfiles, activeBanners });

    res.json({
      success: true,
      totalUsers: totalUsers,
      totalProfiles: totalProfiles,
      activeBanners: activeBanners,
      waitingList: 0,
      verifiedProfiles: 0,
      activeUsers: totalUsers,
      totalAdmins: 0,
      totalViews: 0,
      highlightUsers: 0,
      totalPayments: 0,
      totalRevenue: 0,
      totalMedia: 0,
      totalFavorites: 0,
      stats: {
        users: {
          total: totalUsers,
          active: totalUsers,
          admins: 0,
          byType: []
        },
        profiles: {
          total: totalProfiles,
          visible: totalProfiles,
          verified: 0,
          highlighted: 0
        },
        banners: {
          active: activeBanners,
          custom: 0,
          byCategory: []
        },
        payments: {
          total: 0,
          revenue: 0,
          byStatus: []
        },
        media: {
          total: 0
        },
        favorites: {
          total: 0
        },
        recentPayments: [],
        recentUsers: []
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ [ADMIN STATS] Erro:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;