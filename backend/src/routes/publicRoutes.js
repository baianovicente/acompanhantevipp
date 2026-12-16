const express = require('express');
const router = express.Router();

// Rota de teste
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Rota pública funcionando!' });
});

// Rota dos banners promocionais
router.get('/promotional-banners/public', async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const PromotionalBanner = require('../models/PromotionalBanner');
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