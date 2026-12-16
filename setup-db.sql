CREATE DATABASE IF NOT EXISTS acompanhantevip 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'acompanhantevip'@'localhost' 
IDENTIFIED BY 'Es1977889944#';

GRANT ALL PRIVILEGES ON acompanhantevip.* 
TO 'acompanhantevip'@'localhost';

FLUSH PRIVILEGES;
