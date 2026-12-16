const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Media = sequelize.define('Media', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  profile_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'profiles',
      key: 'id'
    }
  },
  type: {
    type: DataTypes.ENUM('photo', 'video', 'private_photo', 'private_video'),
    allowNull: false
  },
  url: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  thumbnail_url: {
    type: DataTypes.STRING(255)
  },
  is_cover: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_approved: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_private: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  private_price: {
    type: DataTypes.DECIMAL(10, 2)
  },
  order_index: {
    type: DataTypes.INTEGER
  }
}, {
  tableName: 'media',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Media;
