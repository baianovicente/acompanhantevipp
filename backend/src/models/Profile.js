const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Verificar se o sequelize foi importado corretamente
if (!sequelize) {
  console.error('❌ [Profile] Sequelize não disponível!');
  throw new Error('Sequelize não disponível para definir o modelo Profile');
}

const Profile = sequelize.define('Profile', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    },
    onDelete: 'SET NULL'
  },
  display_name: {
    type: DataTypes.STRING(100),
    defaultValue: 'Acompanhante'
  },
  age: {
    type: DataTypes.INTEGER,
    defaultValue: 25
  },
  gender: {
    type: DataTypes.STRING(20),
    defaultValue: 'female'
  },
  city: {
    type: DataTypes.STRING(100),
    defaultValue: 'São Paulo'
  },
  state: {
    type: DataTypes.STRING(2),
    defaultValue: 'SP'
  },
  neighborhood: {
    type: DataTypes.STRING(100)
  },
  phone: {
    type: DataTypes.STRING(20)
  },
  whatsapp: {
    type: DataTypes.STRING(20)
  },
  description: {
    type: DataTypes.TEXT
  },
  rate_min: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 300
  },
  rate_max: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 600
  },
  services: {
    type: DataTypes.ARRAY(DataTypes.TEXT),
    defaultValue: []
  },
  availability: {
    type: DataTypes.STRING(50),
    defaultValue: 'Disponível 24h'
  },
  is_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_available: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_highlight: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  highlight_expires: {
    type: DataTypes.DATE
  },
  verification_selfie_url: {
    type: DataTypes.STRING(255)
  },
  social_media: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  views_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  experience: {
    type: DataTypes.TEXT
  },
  specialties: {
    type: DataTypes.ARRAY(DataTypes.TEXT),
    defaultValue: []
  },
  languages: {
    type: DataTypes.ARRAY(DataTypes.TEXT),
    defaultValue: []
  },
  full_name: {
    type: DataTypes.STRING(100)
  },
  birth_date: {
    type: DataTypes.DATEONLY
  },
  document: {
    type: DataTypes.STRING(20)
  },
  address: {
    type: DataTypes.TEXT
  },
  emergency_contact: {
    type: DataTypes.STRING(100)
  },
  photos: {
    type: DataTypes.ARRAY(DataTypes.TEXT),
    defaultValue: []
  },
  cover_photo: {
    type: DataTypes.TEXT
  },
  avatar: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  last_active: {
    type: DataTypes.DATE,
    allowNull: true,
    defaultValue: DataTypes.NOW
  },
  subscription_plan: {
    type: DataTypes.STRING(50),
    defaultValue: 'basic',
    allowNull: true
  },
  subscription_status: {
    type: DataTypes.STRING(20),
    defaultValue: 'inactive',
    allowNull: true
  },
  subscription_expires_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  banner_contracted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  banner_start_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  banner_end_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  banner_image: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  banner_price: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 200
  },
  banner_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  banner_paid: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  banner_waiting_position: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  banner_waiting_since: {
    type: DataTypes.DATE,
    allowNull: true
  },
  banner_contract_requested: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  banner_contract_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  favorites_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  photos_json: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  is_visible: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  category: {
    type: DataTypes.STRING(50),
    defaultValue: 'mulher',
    allowNull: true,
    validate: {
      isIn: [['mulher', 'homem', 'casal', 'trans']]
    }
  },
  rating: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 0,
    allowNull: true
  }
}, {
  tableName: 'profiles',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

console.log('✅ [Profile] Modelo definido com sucesso!');

module.exports = Profile;