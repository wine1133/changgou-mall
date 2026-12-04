-- 兔南畅购商城 MySQL 8.0 数据模型
-- 运行中的演示服务使用同构 SQLite 数据模型；此脚本用于课程/生产 MySQL 环境。
CREATE DATABASE IF NOT EXISTS changgou DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE changgou;

CREATE TABLE IF NOT EXISTS tb_brand (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL UNIQUE,
  image VARCHAR(500) DEFAULT '',
  letter CHAR(1) NOT NULL,
  seq INT NOT NULL DEFAULT 100,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_type (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT '',
  icon VARCHAR(80) DEFAULT '',
  color VARCHAR(20) DEFAULT '#ff4b2b'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_merchant (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  short_name VARCHAR(80) NOT NULL,
  description VARCHAR(500) DEFAULT '',
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
  followers INT NOT NULL DEFAULT 0,
  color VARCHAR(20) NOT NULL DEFAULT '#ff4b2b'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_product (
  id INT PRIMARY KEY AUTO_INCREMENT,
  merchant_id INT NOT NULL,
  type_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  subtitle VARCHAR(255) DEFAULT '',
  description TEXT,
  price INT NOT NULL COMMENT '单位：分',
  original_price INT NOT NULL COMMENT '单位：分',
  stock INT NOT NULL DEFAULT 0,
  sales INT NOT NULL DEFAULT 0,
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
  image VARCHAR(500) NOT NULL,
  images JSON,
  tag VARCHAR(80) DEFAULT '',
  featured TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  specs JSON,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_merchant FOREIGN KEY (merchant_id) REFERENCES tb_merchant(id),
  CONSTRAINT fk_product_type FOREIGN KEY (type_id) REFERENCES tb_type(id),
  INDEX idx_product_type (type_id),
  INDEX idx_product_merchant (merchant_id),
  INDEX idx_product_active (active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_user (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(80) NOT NULL,
  phone VARCHAR(30) DEFAULT '',
  avatar VARCHAR(500) DEFAULT '',
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_cart (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cart_user_product (user_id, product_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES tb_user(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES tb_product(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_address (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(80) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  region VARCHAR(120) NOT NULL,
  detail VARCHAR(255) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_address_user FOREIGN KEY (user_id) REFERENCES tb_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_order (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  order_no VARCHAR(40) NOT NULL UNIQUE,
  status ENUM('pending','paid','shipped','completed','cancelled') NOT NULL DEFAULT 'pending',
  subtotal INT NOT NULL,
  shipping_fee INT NOT NULL DEFAULT 0,
  discount INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  address_name VARCHAR(80) NOT NULL,
  address_phone VARCHAR(30) NOT NULL,
  address_text VARCHAR(400) NOT NULL,
  remark VARCHAR(500) DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at DATETIME NULL,
  shipped_at DATETIME NULL,
  completed_at DATETIME NULL,
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES tb_user(id),
  INDEX idx_order_user (user_id),
  INDEX idx_order_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_order_item (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  product_image VARCHAR(500) NOT NULL,
  price INT NOT NULL,
  quantity INT NOT NULL,
  CONSTRAINT fk_order_item_order FOREIGN KEY (order_id) REFERENCES tb_order(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_item_product FOREIGN KEY (product_id) REFERENCES tb_product(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_comment (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  user_id INT NOT NULL,
  order_id INT NULL,
  content VARCHAR(1000) NOT NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comment_product FOREIGN KEY (product_id) REFERENCES tb_product(id) ON DELETE CASCADE,
  CONSTRAINT fk_comment_user FOREIGN KEY (user_id) REFERENCES tb_user(id) ON DELETE CASCADE,
  CONSTRAINT fk_comment_order FOREIGN KEY (order_id) REFERENCES tb_order(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO tb_brand (name, image, letter, seq) VALUES
('兔南畅购严选', '/brands/changgou.svg', 'T', 10),
('极客数码', '/brands/geek.svg', 'G', 20),
('花漾个护', '/brands/flora.svg', 'H', 30),
('栖居生活', '/brands/dwell.svg', 'Q', 40),
('光年科技', '/brands/lightyear.svg', 'L', 50),
('山岚食品', '/brands/mountain.svg', 'S', 60),
('轻野运动', '/brands/wild.svg', 'Y', 70),
('日常研究所', '/brands/daily.svg', 'R', 80);
