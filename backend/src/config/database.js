const mysql = require('mysql2/promise');
const { Sequelize } = require('sequelize');
require('dotenv').config();

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'acompanhantevip',
  user: process.env.DB_USER || 'acompanhantevip',
  password: process.env.DB_PASSWORD || 'Es1977889944#',
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
  charset: 'utf8mb4'
};

console.log('🔑 Conectando ao MySQL:', {
  host: DB_CONFIG.host,
  user: DB_CONFIG.user,
  database: DB_CONFIG.database,
  port: DB_CONFIG.port,
  password: '********'
});

// ✅ Pool MySQL - apenas opções válidas
const pool = mysql.createPool({
  host: DB_CONFIG.host,
  port: DB_CONFIG.port,
  user: DB_CONFIG.user,
  password: DB_CONFIG.password,
  database: DB_CONFIG.database,
  waitForConnections: true,
  connectionLimit: DB_CONFIG.connectionLimit,
  queueLimit: DB_CONFIG.queueLimit,
  timezone: DB_CONFIG.timezone,
  charset: DB_CONFIG.charset,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// ✅ Sequelize para ORM (models)
const sequelize = new Sequelize(
  DB_CONFIG.database,
  DB_CONFIG.user,
  DB_CONFIG.password,
  {
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    dialect: 'mysql',
    logging: false,
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true,
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci'
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    timezone: DB_CONFIG.timezone,
    retry: {
      max: 3
    }
  }
);

// ✅ CORRIGIDO: Usar pool.query em vez de pool.execute para evitar erro com LIMIT/OFFSET
async function query(sql, params = []) {
  try {
    const [rows] = await pool.query(sql, params);
    return rows;
  } catch (error) {
    console.error('❌ Erro na query:', error.message);
    console.error('📝 SQL:', sql);
    console.error('📦 Params:', params);
    throw error;
  }
}

// Função para transações
async function transaction(callback) {
  const connection = await pool.getConnection();
  await connection.beginTransaction();
  
  try {
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ✅ Testar conexão MySQL - CORRIGIDO
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Conectado ao MySQL com sucesso!');
    console.log(`📊 Banco: ${DB_CONFIG.database}`);
    console.log(`📊 Host: ${DB_CONFIG.host}:${DB_CONFIG.port}`);
    connection.release();
    
    // ✅ CORRIGIDO: Usar nome de coluna sem palavras reservadas
    const [result] = await pool.query('SELECT 1 AS test_value, NOW() AS server_time');
    console.log('✅ Query de teste executada com sucesso');
    
    return true;
  } catch (error) {
    console.error('❌ Erro ao conectar ao MySQL:', error.message);
    console.log('📋 Detalhes:', {
      host: DB_CONFIG.host,
      user: DB_CONFIG.user,
      database: DB_CONFIG.database,
      port: DB_CONFIG.port
    });
    return false;
  }
}

// Testar conexão Sequelize
async function testSequelizeConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ Sequelize conectado ao MySQL com sucesso!');
    return true;
  } catch (error) {
    console.error('❌ Erro no Sequelize:', error.message);
    return false;
  }
}

// Função para verificar estrutura das tabelas
async function checkTables() {
  try {
    const tables = await query('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);
    console.log('📊 Tabelas encontradas:', tableNames.join(', ') || 'Nenhuma');
    return tableNames;
  } catch (error) {
    console.error('❌ Erro ao listar tabelas:', error.message);
    return [];
  }
}

// Função para criar tabelas se não existirem
async function initDatabase() {
  try {
    console.log('🔧 Inicializando banco de dados...');
    
    // Verificar se já existe conexão
    await testConnection();
    
    // Verificar tabelas existentes
    const tables = await checkTables();
    
    // Se não houver tabelas, podemos criar (opcional)
    if (tables.length === 0) {
      console.log('⚠️ Nenhuma tabela encontrada. Execute as migrações.');
    }
    
    console.log('✅ Banco de dados inicializado com sucesso!');
    return true;
  } catch (error) {
    console.error('❌ Erro ao inicializar banco:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  sequelize,
  query,
  transaction,
  testConnection,
  testSequelizeConnection,
  checkTables,
  initDatabase,
  DB_CONFIG
};