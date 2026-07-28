package com.drone.delivery.service;

import com.drone.delivery.model.Drone;
import com.drone.delivery.repository.DroneRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DroneService {

    private final DroneRepository droneRepository;
    private final RouteOptimizationService routeService;

    public List<Drone> getAllDrones() {
        return droneRepository.findAll();
    }

    public List<Drone> getAvailableDrones() {
        return droneRepository.findByStatus(Drone.DroneStatus.AVAILABLE);
    }

    // Find drones suitable for given payload weight
    public List<Drone> getSuitableDrones(Double payloadKg) {
        int minBattery = 30; // at least 30% battery
        return droneRepository.findSuitableDrones(payloadKg, minBattery);
    }

    public Drone getDroneById(Long id) {
        return droneRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Drone not found: " + id));
    }

    public Drone saveDrone(Drone drone) {
        return droneRepository.save(drone);
    }

    public Drone updateDroneStatus(Long id, Drone.DroneStatus status) {
        Drone drone = getDroneById(id);
        drone.setStatus(status);
        return droneRepository.save(drone);
    }

    public Drone updateDroneLocation(Long id, Double lat, Double lng) {
        Drone drone = getDroneById(id);
        drone.setCurrentLat(lat);
        drone.setCurrentLng(lng);
        return droneRepository.save(drone);
    }

    // Check if drone can complete delivery based on distance and payload
    public boolean canCompleteDelivery(Long droneId, Double distanceKm, Double payloadKg) {
        Drone drone = getDroneById(droneId);
        int batteryNeeded = routeService.estimateBatteryUsage(distanceKm, payloadKg, 10.0);
        return drone.getBatteryLevel() >= batteryNeeded
                && drone.getMaxRangeKm() >= distanceKm
                && drone.getMaxPayloadKg() >= payloadKg;
    }
}
