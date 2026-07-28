package com.drone.delivery.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
@Data
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne
    @JoinColumn(name = "drone_id")
    private Drone drone;

    private Double packageWeightKg;
    private Double pickupLat;
    private Double pickupLng;
    private Double deliveryLat;
    private Double deliveryLng;
    private String pickupAddress;
    private String deliveryAddress;

    @Enumerated(EnumType.STRING)
    private OrderStatus status = OrderStatus.PENDING;

    private Double estimatedDistanceKm;
    private Integer estimatedBatteryUsage;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime deliveredAt;

    public enum OrderStatus { PENDING, ASSIGNED, IN_FLIGHT, DELIVERED, CANCELLED }
}
