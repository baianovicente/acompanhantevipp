const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const PromotionalBanner = require('../models/PromotionalBanner');
const adminAuth = require('../middleware/adminAuth');

// ============================================================
// ROTA PÚBLICA - Buscar banners promocionais (NÃO PRECISA DE TOKEN)
// ✅ AGORA RESPEITA active, visible, start_date e end_date
// ============================================================
router.get('/public', async (req, res) => {
  try {
    const now = new Date();
    
    const banners = await PromotionalBanner.findAll({
      where: {
        active: true,
        visible: true,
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

    console.log(`📸 ${banners.length} banners públicos encontrados`);
    res.json({ success: true, banners });
  } catch (error) {
    console.error('❌ Erro ao buscar banners públicos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// ROTAS ADMIN - Banners Promocionais (REQUEREM TOKEN E ADMIN)
// ============================================================

// GET - Listar todos os banners promocionais
router.get('/', adminAuth, async (req, res) => {
  try {
    const banners = await PromotionalBanner.findAll({
      order: [['position', 'ASC'], ['created_at', 'DESC']]
    });
    res.json({ success: true, banners });
  } catch (error) {
    console.error('❌ Erro ao listar banners promocionais:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET - Buscar um banner promocional
router.get('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const banner = await PromotionalBanner.findByPk(id);
    
    if (!banner) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }
    
    res.json({ success: true, banner });
  } catch (error) {
    console.error('❌ Erro ao buscar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST - Criar banner promocional
router.post('/', adminAuth, async (req, res) => {
  try {
    const { title, image, link, target, position, active, visible, start_date, end_date } = req.body;

    if (!title || !image) {
      return res.status(400).json({ 
        success: false, 
        error: 'Título e imagem são obrigatórios' 
      });
    }

    const banner = await PromotionalBanner.create({
      title,
      image,
      link: link || null,
      target: target || '_blank',
      position: position || 0,
      active: active !== undefined ? active : true,
      visible: visible !== undefined ? visible : true,
      start_date: start_date || null,
      end_date: end_date || null
    });

    res.status(201).json({
      success: true,
      message: 'Banner promocional criado com sucesso!',
      banner
    });
  } catch (error) {
    console.error('❌ Erro ao criar banner promocional:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT - Atualizar banner promocional
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, image, link, target, position, active, visible, start_date, end_date } = req.body;

    const banner = await PromotionalBanner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    await banner.update({
      title: title || banner.title,
      image: image || banner.image,
      link: link !== undefined ? link : banner.link,
      target: target || banner.target,
      position: position !== undefined ? position : banner.position,
      active: active !== undefined ? active : banner.active,
      visible: visible !== undefined ? visible : banner.visible,
      start_date: start_date !== undefined ? start_date : banner.start_date,
      end_date: end_date !== undefined ? end_date : banner.end_date
    });

    res.json({
      success: true,
      message: 'Banner promocional atualizado com sucesso!',
      banner
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE - Remover banner promocional
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const banner = await PromotionalBanner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    await banner.destroy();

    res.json({
      success: true,
      message: 'Banner promocional removido com sucesso!'
    });
  } catch (error) {
    console.error('❌ Erro ao remover banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH - Ativar/Desativar banner promocional
router.patch('/:id/toggle', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { active } = req.body;

    const banner = await PromotionalBanner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    await banner.update({ active: active !== undefined ? active : !banner.active });

    res.json({
      success: true,
      message: `Banner ${banner.active ? 'ativado' : 'desativado'} com sucesso!`,
      banner
    });
  } catch (error) {
    console.error('❌ Erro ao alternar banner:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ PATCH - Alternar visibilidade do banner
router.patch('/:id/visibility', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { visible } = req.body;

    const banner = await PromotionalBanner.findByPk(id);
    if (!banner) {
      return res.status(404).json({ success: false, error: 'Banner não encontrado' });
    }

    await banner.update({ visible: visible !== undefined ? visible : !banner.visible });

    res.json({
      success: true,
      message: `Banner ${banner.visible ? 'visível' : 'oculto'} com sucesso!`,
      banner
    });
  } catch (error) {
    console.error('❌ Erro ao alternar visibilidade:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;