const mysql = require('mysql2/promise')
const bcrypt = require('bcryptjs')
const { execSync } = require('child_process')
require('dotenv').config()

// Auto-start MySQL service if stopped (Windows)
function startMySQL() {
  try {
    const status = execSync('sc query MySQL80', { encoding: 'utf8' })
    if (status.includes('STOPPED')) {
      console.log('🔄 MySQL80 is stopped. Starting...')
      execSync('net start MySQL80', { encoding: 'utf8' })
      console.log('✅ MySQL80 started')
      // Wait for MySQL to be ready
      execSync('ping -n 4 127.0.0.1 > nul', { shell: true })
    }
  } catch (e) {
    // Service may already be running or not found — continue
  }
}

async function initDB() {
  // Try to start MySQL if needed
  startMySQL()

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  })

  await conn.query('CREATE DATABASE IF NOT EXISTS drone_delivery')
  await conn.query('USE drone_delivery')

  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('ADMIN','OPERATOR','CUSTOMER') DEFAULT 'CUSTOMER',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`)

  await conn.query(`
    CREATE TABLE IF NOT EXISTS drones (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      model VARCHAR(100),
      max_payload_kg DOUBLE NOT NULL,
      max_range_km DOUBLE NOT NULL,
      battery_capacity_mah INT NOT NULL,
      battery_level INT DEFAULT 100,
      status ENUM('AVAILABLE','IN_FLIGHT','CHARGING','MAINTENANCE') DEFAULT 'AVAILABLE',
      current_lat DOUBLE DEFAULT 12.9716,
      current_lng DOUBLE DEFAULT 77.5946,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`)

  await conn.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      customer_id INT,
      drone_id INT,
      package_weight_kg DOUBLE NOT NULL,
      pickup_lat DOUBLE NOT NULL,
      pickup_lng DOUBLE NOT NULL,
      delivery_lat DOUBLE NOT NULL,
      delivery_lng DOUBLE NOT NULL,
      pickup_address VARCHAR(255),
      delivery_address VARCHAR(255),
      status ENUM('PENDING','ASSIGNED','IN_FLIGHT','DELIVERED','CANCELLED') DEFAULT 'PENDING',
      estimated_distance_km DOUBLE,
      estimated_battery_usage INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      delivered_at TIMESTAMP NULL
    )`)

  await conn.query(`
    CREATE TABLE IF NOT EXISTS flight_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id INT,
      drone_id INT,
      lat DOUBLE NOT NULL,
      lng DOUBLE NOT NULL,
      altitude DOUBLE DEFAULT 50,
      battery_level INT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`)

  // Seed drones if empty
  const [drones] = await conn.query('SELECT COUNT(*) as cnt FROM drones')
  if (drones[0].cnt === 0) {
    await conn.query(`
      INSERT INTO drones (name, model, max_payload_kg, max_range_km, battery_capacity_mah, battery_level, status) VALUES
      ('Nova-Alpha',   'DJI-X500',    2.5,  30, 5000, 100, 'AVAILABLE'),
      ('Nova-Beta',    'DJI-X800',    5.0,  25, 8000,  85, 'AVAILABLE'),
      ('Nova-Gamma',   'Custom-H1',   1.0,  50, 3500,  92, 'AVAILABLE'),
      ('Nova-Delta',   'Custom-H2',  10.0,  15,12000,  78, 'AVAILABLE'),
      ('Nova-Echo',    'DJI-M300',    6.0,  35, 9000,  95, 'AVAILABLE'),
      ('Nova-Foxtrot', 'DJI-M600',    8.0,  20,11000,  88, 'AVAILABLE'),
      ('Nova-Golf',    'Autel-EVO',   3.0,  40, 6000,  72, 'AVAILABLE'),
      ('Nova-Hotel',   'Skydio-X2',   2.0,  45, 5500,  90, 'AVAILABLE'),
      ('Nova-India',   'Custom-H3',   4.0,  28, 7000,  65, 'CHARGING'),
      ('Nova-Juliet',  'DJI-Agras',  12.0,  12,14000,  80, 'AVAILABLE'),
      ('Nova-Kilo',    'DJI-X500',    2.5,  30, 5000,  97, 'AVAILABLE'),
      ('Nova-Lima',    'Custom-H1',   1.5,  55, 4000,  83, 'AVAILABLE'),
      ('Nova-Mike',    'DJI-M300',    6.5,  32, 9500,  76, 'AVAILABLE'),
      ('Nova-November','Autel-EVO',   3.5,  38, 6500,  91, 'AVAILABLE'),
      ('Nova-Oscar',   'DJI-X800',    5.5,  22, 8500,  69, 'CHARGING'),
      ('Nova-Papa',    'Skydio-X2',   2.2,  48, 5800,  87, 'AVAILABLE'),
      ('Nova-Quebec',  'Custom-H2',   9.0,  18,13000,  74, 'AVAILABLE'),
      ('Nova-Romeo',   'DJI-M600',    7.5,  24,10500,  93, 'AVAILABLE'),
      ('Nova-Sierra',  'Custom-H3',   4.5,  26, 7500,  61, 'MAINTENANCE'),
      ('Nova-Tango',   'DJI-Agras',  11.0,  14,13500,  82, 'AVAILABLE')
    `)
  }

  // Seed admin user if empty
  const [users] = await conn.query('SELECT COUNT(*) as cnt FROM users')
  if (users[0].cnt === 0) {
    const hash = await bcrypt.hash('admin123', 10)
    await conn.query(
      `INSERT INTO users (username, email, password, role) VALUES ('admin', 'admin@drone.com', '${hash}', 'ADMIN')`
    )
  }

  await conn.end()
  console.log('✅ Database initialized successfully')
}

module.exports = initDB
