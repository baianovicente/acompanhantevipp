-- ============================================================
-- TABELA DE NOTIFICAÇÕES
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(255),
    icon VARCHAR(50),
    is_read BOOLEAN DEFAULT FALSE,
    metadata JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    INDEX idx_user_read (user_id, is_read),
    INDEX idx_type (type),
    INDEX idx_created (created_at)
);

-- ============================================================
-- CRIAR NOTIFICAÇÕES INICIAIS PARA USUÁRIOS EXISTENTES
-- ============================================================

INSERT INTO notifications (id, user_id, type, title, message, icon, is_read, created_at)
SELECT 
    UUID(),
    u.id,
    'welcome',
    '👋 Bem-vindo ao AcompanhanteVIPP!',
    'Comece a indicar amigos e ganhe R$ 100,00 ao atingir 10 indicações ativas!',
    '🎯',
    0,
    NOW()
FROM users u
WHERE u.is_active = 1
AND NOT EXISTS (
    SELECT 1 FROM notifications n 
    WHERE n.user_id = u.id AND n.type = 'welcome'
);
