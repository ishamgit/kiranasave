-- KiranaSave MySQL Database Schema
CREATE DATABASE IF NOT EXISTS kiranasave
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kiranasave;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'shopkeeper', 'admin') NOT NULL DEFAULT 'customer',
  locality VARCHAR(120) NULL,
  pincode VARCHAR(12) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_locality (locality),
  INDEX idx_users_pincode (pincode)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS shops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  address VARCHAR(255) NOT NULL,
  locality VARCHAR(120) NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Bengaluru',
  pincode VARCHAR(12) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  phone VARCHAR(20) NOT NULL,
  opening_hours VARCHAR(100) NOT NULL DEFAULT '8:00 AM - 9:30 PM',
  verification_status ENUM('pending', 'verified', 'rejected', 'suspended') NOT NULL DEFAULT 'pending',
  admin_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_shops_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_shops_locality (locality),
  INDEX idx_shops_pincode (pincode),
  INDEX idx_shops_coords (latitude, longitude),
  INDEX idx_shops_verification (verification_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shop_id INT NOT NULL,
  name VARCHAR(160) NOT NULL,
  brand VARCHAR(100) NULL,
  category VARCHAR(80) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT '1 pack',
  description TEXT NULL,
  listing_type ENUM('near_expiry', 'surplus', 'slow_moving') NOT NULL DEFAULT 'near_expiry',
  cost_price DECIMAL(10, 2) NOT NULL,
  mrp DECIMAL(10, 2) NOT NULL,
  selling_price DECIMAL(10, 2) NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 1,
  expiry_date DATE NOT NULL,
  image_url VARCHAR(500) NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  unavailable_reason VARCHAR(60) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_shop FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
  INDEX idx_products_name (name),
  INDEX idx_products_category (category),
  INDEX idx_products_expiry (expiry_date),
  INDEX idx_products_available (is_available)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(24) NOT NULL UNIQUE,
  pickup_code VARCHAR(10) NOT NULL,
  customer_id INT NOT NULL,
  shop_id INT NOT NULL,
  status ENUM('pending', 'confirmed', 'ready_for_pickup', 'collected', 'cancelled') NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(40) NOT NULL DEFAULT 'pay_at_store',
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_savings DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  pickup_slot VARCHAR(80) NOT NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_orders_shop FOREIGN KEY (shop_id) REFERENCES shops(id),
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_shop (shop_id),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  mrp DECIMAL(10, 2) NOT NULL,
  expiry_date DATE NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  shop_id INT NULL,
  order_id INT NULL,
  subject VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('open', 'in_review', 'resolved', 'dismissed') NOT NULL DEFAULT 'open',
  admin_response TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaints_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_complaints_shop FOREIGN KEY (shop_id) REFERENCES shops(id),
  CONSTRAINT fk_complaints_order FOREIGN KEY (order_id) REFERENCES orders(id),
  INDEX idx_complaints_status (status)
) ENGINE=InnoDB;
