-- ============================================================
-- TABELA DE INDICAÇÕES
-- ============================================================

CREATE TABLE IF NOT EXISTS referrals (
    id VARCHAR(36) PRIMARY KEY,
    referrer_id VARCHAR(36) NOT NULL,
    referred_id VARCHAR(36) NOT NULL,
    referral_code VARCHAR(20) NOT NULL,
    status ENUM('pending', 'active', 'completed', 'canceled') DEFAULT 'pending',
    bonus_amount DECIMAL(10,2) DEFAULT 100.00,
    bonus_paid BOOLEAN DEFAULT FALSE,
    paid_at DATETIME,
    metadata JSON,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (referred_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_referral (referrer_id, referred_id),
    INDEX idx_referrer (referrer_id),
    INDEX idx_referred (referred_id),
    INDEX idx_code (referral_code),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
);

-- ============================================================
-- ADICIONAR CAMPOS NA TABELA USERS
-- ============================================================

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS referral_code VARCHAR(20) UNIQUE,
ADD COLUMN IF NOT EXISTS referred_by VARCHAR(36),
ADD COLUMN IF NOT EXISTS wallet_balance DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS plan VARCHAR(20) DEFAULT 'free',
ADD COLUMN IF NOT EXISTS plan_expires_at DATETIME,
ADD COLUMN IF NOT EXISTS plan_started_at DATETIME,
ADD FOREIGN KEY (referred_by) REFERENCES users(id) ON DELETE SET NULL;

-- ============================================================
-- ATUALIZAR USUÁRIOS EXISTENTES COM CÓDIGO
-- ============================================================

UPDATE users 
SET referral_code = UPPER(CONCAT(
    SUBSTRING(MD5(RAND()), 1, 4),
    SUBSTRING(MD5(RAND()), 5, 4)
)) 
WHERE referral_code IS NULL;
