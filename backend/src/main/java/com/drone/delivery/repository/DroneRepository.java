package com.drone.delivery.repository;

import com.drone.delivery.model.Drone;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface DroneRepository extends JpaRepository<Drone, Long> {
    List<Drone> findByStatus(Drone.DroneStatus status);

    @Query("SELECT d FROM Drone d WHERE d.status = 'AVAILABLE' AND d.maxPayloadKg >= :weight AND d.batteryLevel >= :minBattery ORDER BY d.maxRangeKm DESC")
    List<Drone> findSuitableDrones(Double weight, Integer minBattery);
}
