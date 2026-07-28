package com.drone.delivery.repository;

import com.drone.delivery.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerId(Long customerId);
    List<Order> findByDroneId(Long droneId);
    List<Order> findByStatus(Order.OrderStatus status);
}
