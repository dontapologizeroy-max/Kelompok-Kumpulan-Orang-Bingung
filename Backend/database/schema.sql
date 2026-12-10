CREATE DATABASE IF NOT EXISTS xdy_billing
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE xdy_billing;

CREATE TABLE IF NOT EXISTS roles (
  id_role TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama_role VARCHAR(30) NOT NULL UNIQUE,
  deskripsi VARCHAR(150),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO roles (nama_role, deskripsi) VALUES
  ('ADMIN', 'Administrator sistem'),
  ('OPERATOR', 'Operator dan kasir'),
  ('TEKNISI', 'Teknisi komputer'),
  ('OWNER', 'Pemilik usaha');

CREATE TABLE IF NOT EXISTS computer_types (
  id_type INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama_type VARCHAR(30) NOT NULL UNIQUE,
  deskripsi TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO computer_types (nama_type, deskripsi) VALUES
  ('REGULER', 'Area standar untuk browsing, tugas, dan game ringan'),
  ('VIP', 'Area gaming spesifikasi menengah ke atas dengan kenyamanan ekstra'),
  ('VVIP', 'Ruangan privat dengan spesifikasi flagship dan kursi premium');

CREATE TABLE IF NOT EXISTS users (
  id_user BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_role TINYINT UNSIGNED NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'AKTIF',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (id_role)
    REFERENCES roles (id_role) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_users_role (id_role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS computers (
  id_computer BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_type INT UNSIGNED NOT NULL,
  kode_computer VARCHAR(20) NOT NULL UNIQUE,
  spesifikasi TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'TERSEDIA',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_computers_type FOREIGN KEY (id_type)
    REFERENCES computer_types (id_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_computers_type_status (id_type, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customers (
  id_customer BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama_customer VARCHAR(100) NOT NULL,
  no_telepon VARCHAR(20),
  kode_member VARCHAR(30) UNIQUE,
  status_member TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_name (nama_customer)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS packages (
  id_package BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_type INT UNSIGNED NOT NULL,
  nama_paket VARCHAR(60) NOT NULL,
  jenis_tarif VARCHAR(20) NOT NULL,
  durasi_menit INT UNSIGNED NOT NULL,
  harga DECIMAL(12,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'AKTIF',
  deskripsi VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_packages_type FOREIGN KEY (id_type)
    REFERENCES computer_types (id_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_packages_type_status (id_type, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  id_session BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_computer BIGINT UNSIGNED NOT NULL,
  id_package BIGINT UNSIGNED NULL,
  id_customer BIGINT UNSIGNED NULL,
  id_operator BIGINT UNSIGNED NOT NULL,
  waktu_mulai DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  waktu_selesai DATETIME NULL,
  durasi_menit INT UNSIGNED NOT NULL DEFAULT 0,
  jenis_tarif_snapshot VARCHAR(20) NOT NULL,
  harga_snapshot DECIMAL(12,2) NOT NULL,
  durasi_paket_snapshot INT UNSIGNED NOT NULL DEFAULT 0,
  total_biaya DECIMAL(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'AKTIF',
  catatan VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sessions_computer FOREIGN KEY (id_computer)
    REFERENCES computers (id_computer) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_package FOREIGN KEY (id_package)
    REFERENCES packages (id_package) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_sessions_customer FOREIGN KEY (id_customer)
    REFERENCES customers (id_customer) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_sessions_operator FOREIGN KEY (id_operator)
    REFERENCES users (id_user) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_sessions_status_start (status, waktu_mulai),
  INDEX idx_sessions_computer (id_computer),
  INDEX idx_sessions_customer (id_customer)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
  id_transaction BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_session BIGINT UNSIGNED NOT NULL UNIQUE,
  id_operator BIGINT UNSIGNED NOT NULL,
  no_invoice VARCHAR(50) NOT NULL UNIQUE,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  diskon DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_bayar DECIMAL(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'BELUM_BAYAR',
  tanggal_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at DATETIME NULL,
  CONSTRAINT fk_transactions_session FOREIGN KEY (id_session)
    REFERENCES sessions (id_session) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_transactions_operator FOREIGN KEY (id_operator)
    REFERENCES users (id_user) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_transactions_status_date (status, tanggal_transaksi)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id_payment BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_transaction BIGINT UNSIGNED NOT NULL,
  id_operator BIGINT UNSIGNED NOT NULL,
  metode_pembayaran VARCHAR(20) NOT NULL,
  jumlah_dibayar DECIMAL(12,2) NOT NULL,
  uang_diterima DECIMAL(12,2) NOT NULL DEFAULT 0,
  kembalian DECIMAL(12,2) NOT NULL DEFAULT 0,
  tanggal_bayar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_transaction FOREIGN KEY (id_transaction)
    REFERENCES transactions (id_transaction) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payments_operator FOREIGN KEY (id_operator)
    REFERENCES users (id_user) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_payments_transaction_date (id_transaction, tanggal_bayar)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_logs (
  id_log BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_user BIGINT UNSIGNED NOT NULL,
  aktivitas VARCHAR(100) NOT NULL,
  tabel_referensi VARCHAR(50),
  id_referensi VARCHAR(50),
  keterangan TEXT,
  ip_address VARCHAR(45),
  waktu TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_logs_user FOREIGN KEY (id_user)
    REFERENCES users (id_user) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_activity_logs_user_time (id_user, waktu),
  INDEX idx_activity_logs_reference (tabel_referensi, id_referensi)
) ENGINE=InnoDB;
