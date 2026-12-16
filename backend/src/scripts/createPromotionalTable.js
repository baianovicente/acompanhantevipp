const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

async function createTable() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco');

    // Definir o modelo diretamente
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
        defaultValue: true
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

    // Sincronizar (cria a tabela se não existir)
    await PromotionalBanner.sync({ force: false });
    console.log('✅ Tabela promotional_banners criada/verificada com sucesso!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error('Detalhes:', error);
    process.exit(1);
  }
}

createTable();
