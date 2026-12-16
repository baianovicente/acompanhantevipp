const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
    console.log('📦 [MIGRATION] Iniciando migrações...');
    
    const config = {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 3306,
        database: process.env.DB_NAME || 'acompanhantevip',
        user: process.env.DB_USER || 'acompanhantevip',
        password: process.env.DB_PASSWORD || 'Es1977889944#'
    };

    let connection;
    try {
        connection = await mysql.createConnection(config);
        
        // Verificar tabelas existentes
        const [tables] = await connection.query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'
        `, [config.database]);
        
        const existingTables = tables.map(t => t.TABLE_NAME);
        console.log(`📊 Tabelas existentes: ${existingTables.length}`);
        
        // Lista de tabelas necessárias
        const requiredTables = [
            'users', 'profiles', 'stories', 'notifications',
            'banners', 'plans', 'payments', 'favorites',
            'admin_users', 'config', 'audit_logs',
            'profile_media', 'profile_services', 'album_photos',
            'promotional_banners', 'media'
        ];
        
        // Verificar tabelas faltando
        const missingTables = requiredTables.filter(t => !existingTables.includes(t));
        
        if (missingTables.length === 0) {
            console.log('✅ Todas as tabelas existem!');
            return true;
        }
        
        console.log(`⚠️ Tabelas faltando: ${missingTables.join(', ')}`);
        
        // Criar tabelas faltando
        for (const table of missingTables) {
            await createTable(connection, table, config.database);
        }
        
        // Verificar estrutura das tabelas críticas
        await fixStoriesTable(connection);
        
        console.log('✅ Migrações concluídas!');
        return true;
        
    } catch (error) {
        console.error('❌ Erro nas migrações:', error.message);
        return false;
    } finally {
        if (connection) await connection.end();
    }
}

async function createTable(connection, tableName, database) {
    console.log(`📝 Criando tabela: ${tableName}`);
    
    const tableSchemas = {
        users: `
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                user_type ENUM('acompanhante', 'cliente', 'admin') DEFAULT 'cliente',
                is_active BOOLEAN DEFAULT TRUE,
                is_admin BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_email (email),
                INDEX idx_user_type (user_type)
            )
        `,
        profiles: `
            CREATE TABLE IF NOT EXISTS profiles (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                user_id VARCHAR(36) UNIQUE NOT NULL,
                display_name VARCHAR(100),
                bio TEXT,
                avatar VARCHAR(500),
                category VARCHAR(50),
                city VARCHAR(100),
                age INT,
                phone VARCHAR(20),
                is_visible BOOLEAN DEFAULT TRUE,
                is_verified BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id),
                INDEX idx_category (category),
                INDEX idx_city (city)
            )
        `,
        stories: `
            CREATE TABLE IF NOT EXISTS stories (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                profile_id VARCHAR(36) NOT NULL,
                image_url VARCHAR(500) NOT NULL,
                video_url VARCHAR(500),
                caption TEXT,
                status ENUM('active', 'inactive', 'expired') DEFAULT 'active',
                expires_at TIMESTAMP,
                views_count INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
                INDEX idx_profile_id (profile_id),
                INDEX idx_status (status),
                INDEX idx_expires_at (expires_at)
            )
        `,
        notifications: `
            CREATE TABLE IF NOT EXISTS notifications (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                user_id VARCHAR(36) NOT NULL,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                type VARCHAR(50) DEFAULT 'info',
                is_read BOOLEAN DEFAULT FALSE,
                link VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id),
                INDEX idx_is_read (is_read)
            )
        `,
        banners: `
            CREATE TABLE IF NOT EXISTS banners (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                title VARCHAR(255) NOT NULL,
                image_url VARCHAR(500) NOT NULL,
                link_url VARCHAR(500),
                target VARCHAR(20) DEFAULT '_blank',
                order_index INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                visible BOOLEAN DEFAULT TRUE,
                category VARCHAR(50),
                start_date TIMESTAMP,
                end_date TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_is_active (is_active),
                INDEX idx_category (category)
            )
        `,
        plans: `
            CREATE TABLE IF NOT EXISTS plans (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                name VARCHAR(100) NOT NULL,
                price DECIMAL(10,2) NOT NULL,
                duration_days INT NOT NULL,
                features JSON,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `,
        payments: `
            CREATE TABLE IF NOT EXISTS payments (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                user_id VARCHAR(36) NOT NULL,
                plan_id VARCHAR(36) NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
                payment_method VARCHAR(50),
                transaction_id VARCHAR(255),
                payment_data JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id),
                INDEX idx_status (status)
            )
        `,
        favorites: `
            CREATE TABLE IF NOT EXISTS favorites (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                user_id VARCHAR(36) NOT NULL,
                profile_id VARCHAR(36) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
                UNIQUE KEY unique_favorite (user_id, profile_id)
            )
        `
    };
    
    const sql = tableSchemas[tableName];
    if (sql) {
        await connection.query(sql);
        console.log(`✅ Tabela ${tableName} criada!`);
    } else {
        // Tabela genérica
        await connection.query(`
            CREATE TABLE IF NOT EXISTS ${tableName} (
                id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log(`✅ Tabela ${tableName} criada (estrutura básica)`);
    }
}

async function fixStoriesTable(connection) {
    try {
        // Verificar colunas da tabela stories
        const [columns] = await connection.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'stories'
        `);
        
        const colNames = columns.map(c => c.COLUMN_NAME);
        
        // Verificar se media_url existe (deve ser image_url)
        if (colNames.includes('media_url') && !colNames.includes('image_url')) {
            console.log('🔄 Renomeando coluna media_url para image_url...');
            await connection.query('ALTER TABLE stories CHANGE COLUMN media_url image_url VARCHAR(500) NOT NULL');
            console.log('✅ Coluna renomeada!');
        }
        
        // Adicionar colunas faltando
        const required = ['image_url', 'video_url', 'caption', 'status', 'expires_at', 'views_count'];
        for (const col of required) {
            if (!colNames.includes(col)) {
                let type = 'VARCHAR(500)';
                if (col === 'caption') type = 'TEXT';
                else if (col === 'status') type = "ENUM('active', 'inactive', 'expired') DEFAULT 'active'";
                else if (col === 'expires_at') type = 'TIMESTAMP';
                else if (col === 'views_count') type = 'INT DEFAULT 0';
                
                try {
                    await connection.query(`ALTER TABLE stories ADD COLUMN ${col} ${type}`);
                    console.log(`✅ Coluna ${col} adicionada em stories`);
                } catch (error) {
                    console.log(`⚠️ Não foi possível adicionar ${col}: ${error.message}`);
                }
            }
        }
    } catch (error) {
        console.log('⚠️ Erro ao verificar stories:', error.message);
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    runMigrations().then(() => {
        process.exit(0);
    }).catch(() => {
        process.exit(1);
    });
}

module.exports = { runMigrations };
