const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const PromotionalBanner = require('../models/PromotionalBanner');

// ============================================================
// ROTA PÚBLICA - Banners Promocionais (NÃO PRECISA DE TOKEN)
// ============================================================
router.get('/promotional-banners/public', async (req, res) => {
  try {
    const now = new Date();
    
    const banners = await PromotionalBanner.findAll({
      where: {
        active: true,
        [Op.or]: [
          { start_date: null },
          { start_date: { [Op.lte]: now } }
        ],
        [Op.or]: [
          { end_date: null },
          { end_date: { [Op.gte]: now } }
        ]
      },
      order: [['position', 'ASC'], ['created_at', 'DESC']],
      attributes: ['id', 'title', 'image', 'link', 'target']
    });

    res.json({ success: true, banners });
  } catch (error) {
    console.error('❌ Erro ao buscar banners públicos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;