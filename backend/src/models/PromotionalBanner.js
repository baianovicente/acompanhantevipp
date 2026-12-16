const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PromotionalBanner = sequelize.define('PromotionalBanner', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  image: {
    type: DataTypes.STRING(500),
    allowNull: false
  },
  link: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  target: {
    type: DataTypes.STRING(50),
    defaultValue: '_blank'
  },
  position: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Banner ativo/desativado pelo admin'
  },
  visible: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Banner visível/oculto no carrossel'
  },
  start_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  end_date: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'promotional_banners',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = PromotionalBanner;