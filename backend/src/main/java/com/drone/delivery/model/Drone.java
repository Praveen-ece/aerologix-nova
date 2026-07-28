package com.drone.delivery.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "drones")
@Data
public class Drone {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String model;
    private Double maxPayloadKg;
    private Double maxRangeKm;
    private Integer batteryCapacityMah;
    private Integer batteryLevel = 100;

    @Enumerated(EnumType.STRING)
    private DroneStatus status = DroneStatus.AVAILABLE;

    private Double currentLat = 12.9716;
    private Double currentLng = 77.5946;

    private LocalDateTime createdAt = LocalDateTime.now();

    public enum DroneStatus { AVAILABLE, IN_FLIGHT, CHARGING, MAINTENANCE }
}
