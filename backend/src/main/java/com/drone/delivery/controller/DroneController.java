package com.drone.delivery.controller;

import com.drone.delivery.model.Drone;
import com.drone.delivery.service.DroneService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/drones")
@RequiredArgsConstructor
public class DroneController {

    private final DroneService droneService;

    @GetMapping
    public List<Drone> getAllDrones() { return droneService.getAllDrones(); }

    @GetMapping("/available")
    public List<Drone> getAvailable() { return droneService.getAvailableDrones(); }

    // Get drones suitable for given payload weight
    @GetMapping("/suitable")
    public List<Drone> getSuitable(@RequestParam Double payload) {
        return droneService.getSuitableDrones(payload);
    }

    @GetMapping("/{id}")
    public Drone getDrone(@PathVariable Long id) { return droneService.getDroneById(id); }

    @PostMapping
    public Drone createDrone(@RequestBody Drone drone) { return droneService.saveDrone(drone); }

    @PutMapping("/{id}/status")
    public Drone updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return droneService.updateDroneStatus(id, Drone.DroneStatus.valueOf(body.get("status")));
    }

    @PutMapping("/{id}/location")
    public Drone updateLocation(@PathVariable Long id, @RequestBody Map<String, Double> body) {
        return droneService.updateDroneLocation(id, body.get("lat"), body.get("lng"));
    }

    @GetMapping("/{id}/can-deliver")
    public ResponseEntity<?> canDeliver(@PathVariable Long id,
            @RequestParam Double distance, @RequestParam Double payload) {
        boolean can = droneService.canCompleteDelivery(id, distance, payload);
        return ResponseEntity.ok(Map.of("canDeliver", can));
    }
}
