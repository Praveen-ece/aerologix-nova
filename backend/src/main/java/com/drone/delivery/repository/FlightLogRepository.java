package com.drone.delivery.repository;

import com.drone.delivery.model.FlightLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FlightLogRepository extends JpaRepository<FlightLog, Long> {
    List<FlightLog> findByOrderIdOrderByTimestampAsc(Long orderId);
    List<FlightLog> findByDroneIdOrderByTimestampDesc(Long droneId);
}
