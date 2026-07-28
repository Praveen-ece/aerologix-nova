package com.drone.delivery.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "flight_logs")
@Data
public class FlightLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "order_id")
    private Order order;

    @ManyToOne
    @JoinColumn(name = "drone_id")
    private Drone drone;

    private Double lat;
    private Double lng;
    private Double altitude = 50.0;
    private Double speed = 15.0;
    private Integer batteryLevel;
    private LocalDateTime timestamp = LocalDateTime.now();
}
