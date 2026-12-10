-- CleanMarket Fintech SpA - Base de Datos (EFT)
-- Script autocontenido e idempotente para inicializar una BD nueva.

CREATE DATABASE IF NOT EXISTS cleanmarket;
USE cleanmarket;

CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    categoria VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_productos_categoria (categoria)
);

CREATE TABLE IF NOT EXISTS ordenes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'procesado', 'enviado', 'entregado', 'error') DEFAULT 'pendiente',
    items JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_ordenes_order_id (order_id),
    INDEX idx_ordenes_user_id (user_id),
    INDEX idx_ordenes_estado (estado)
);

CREATE TABLE IF NOT EXISTS clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    nombre VARCHAR(150),
    email VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_clientes_user_id (user_id)
);

INSERT INTO productos (id, nombre, descripcion, precio, stock, categoria) VALUES
(1, 'Detergente liquido 3L', 'Detergente concentrado para ropa, aroma fresco', 5990.00, 120, 'Lavado'),
(2, 'Lavalozas concentrado 750ml', 'Lavalozas biodegradable con alto poder desengrasante', 2490.00, 150, 'Cocina'),
(3, 'Cloro gel 900ml', 'Desinfectante para banos y superficies', 1990.00, 200, 'Desinfeccion'),
(4, 'Limpiador multiuso 1L', 'Limpieza de superficies con formula antibacterial', 3290.00, 100, 'Hogar'),
(5, 'Pack esponjas x6', 'Esponjas multiuso doble cara para cocina', 1890.00, 180, 'Accesorios'),
(6, 'Jabon liquido manos 500ml', 'Jabon antibacterial para manos con humectante', 2790.00, 90, 'Higiene personal')
ON DUPLICATE KEY UPDATE
    nombre=VALUES(nombre),
    descripcion=VALUES(descripcion),
    precio=VALUES(precio),
    stock=VALUES(stock),
    categoria=VALUES(categoria);

-- 2026 - Adaptado para CleanMarket Fintech SpA (EFT ARY1102)
