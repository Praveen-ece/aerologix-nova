CREATE DATABASE IF NOT EXISTS drone_delivery;
USE drone_delivery;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('ADMIN','OPERATOR','CUSTOMER') DEFAULT 'CUSTOMER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drones (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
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
);

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT,
    drone_id BIGINT,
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
    delivered_at TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES users(id),
    FOREIGN KEY (drone_id) REFERENCES drones(id)
);

CREATE TABLE IF NOT EXISTS flight_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT,
    drone_id BIGINT,
    lat DOUBLE NOT NULL,
    lng DOUBLE NOT NULL,
    altitude DOUBLE DEFAULT 50,
    speed DOUBLE DEFAULT 15,
    battery_level INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (drone_id) REFERENCES drones(id)
);

-- Sample drones
INSERT IGNORE INTO drones (name, model, max_payload_kg, max_range_km, battery_capacity_mah, battery_level, status) VALUES
('DroneAlpha', 'DJI-X500', 2.5, 30, 5000, 100, 'AVAILABLE'),
('DroneBeta', 'DJI-X800', 5.0, 25, 8000, 85, 'AVAILABLE'),
('DroneGamma', 'Custom-H1', 1.0, 50, 3500, 92, 'AVAILABLE'),
('DroneDelta', 'Custom-H2', 10.0, 15, 12000, 78, 'AVAILABLE');

-- Sample admin user (password: admin123)
INSERT IGNORE INTO users (username, email, password, role) VALUES
('admin', 'admin@drone.com', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', 'ADMIN');
