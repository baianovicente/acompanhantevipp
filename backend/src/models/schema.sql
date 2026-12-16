-- Criação do banco de dados
CREATE DATABASE acompanhantevip;

\c acompanhantevip;

-- Tabela Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_type VARCHAR(20) CHECK (user_type IN ('companion', 'admin')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    verification_token VARCHAR(255),
    reset_password_token VARCHAR(255)
);

-- Tabela Profiles
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    age INTEGER CHECK (age >= 18),
    gender VARCHAR(20) CHECK (gender IN ('female', 'male', 'couple', 'trans')),
    city VARCHAR(100),
    state VARCHAR(2),
    neighborhood VARCHAR(100),
    phone VARCHAR(20),
    whatsapp VARCHAR(20),
    description TEXT,
    rate_min DECIMAL(10,2),
    rate_max DECIMAL(10,2),
    services TEXT[],
    availability VARCHAR(50),
    is_verified BOOLEAN DEFAULT false,
    is_available BOOLEAN DEFAULT false,
    is_highlight BOOLEAN DEFAULT false,
    highlight_expires TIMESTAMP,
    verification_selfie_url VARCHAR(255),
    social_media JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    views_count INTEGER DEFAULT 0
);

-- Tabela Media
CREATE TABLE media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type VARCHAR(20) CHECK (type IN ('photo', 'video', 'private_photo', 'private_video')),
    url VARCHAR(255) NOT NULL,
    thumbnail_url VARCHAR(255),
    is_cover BOOLEAN DEFAULT false,
    is_approved BOOLEAN DEFAULT false,
    is_private BOOLEAN DEFAULT false,
    private_price DECIMAL(10,2),
    order_index INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela Payments
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(20) CHECK (type IN ('subscription', 'highlight', 'private_content')),
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
    payment_method VARCHAR(20) CHECK (payment_method IN ('pix', 'credit_card', 'bank_slip')),
    transaction_id VARCHAR(255),
    payment_data JSONB,
    expires_at TIMESTAMP,
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela Config
CREATE TABLE config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by UUID REFERENCES users(id)
);

-- Índices para performance
CREATE INDEX idx_profiles_city ON profiles(city);
CREATE INDEX idx_profiles_gender ON profiles(gender);
CREATE INDEX idx_profiles_is_highlight ON profiles(is_highlight);
CREATE INDEX idx_profiles_is_available ON profiles(is_available);
CREATE INDEX idx_media_profile_id ON media(profile_id);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);

-- Inserir admin padrão
INSERT INTO users (email, password_hash, user_type, is_active) 
VALUES ('admin@acompanhantevip.com', '$2a$10$YourHashedPasswordHere', 'admin', true);

-- Inserir configurações padrão
INSERT INTO config (key, value) VALUES 
('subscription_price', '{"value": 19.90, "currency": "BRL"}'),
('highlight_price', '{"value": 99.90, "currency": "BRL"}'),
('site_logo', '{"url": "/images/logos/logo.png"}');
