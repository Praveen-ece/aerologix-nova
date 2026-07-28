package com.drone.delivery.controller;

import com.drone.delivery.model.*;
import com.drone.delivery.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final RouteOptimizationService routeService;

    @PostMapping
    public Order createOrder(@RequestBody Order order) {
        return orderService.createOrder(order);
    }

    @GetMapping
    public List<Order> getAllOrders() { return orderService.getAllOrders(); }

    @GetMapping("/{id}")
    public Order getOrder(@PathVariable Long id) { return orderService.getOrderById(id); }

    @GetMapping("/customer/{customerId}")
    public List<Order> getByCustomer(@PathVariable Long customerId) {
        return orderService.getOrdersByCustomer(customerId);
    }

    @PutMapping("/{id}/assign/{droneId}")
    public Order assignDrone(@PathVariable Long id, @PathVariable Long droneId) {
        return orderService.assignDrone(id, droneId);
    }

    @PutMapping("/{id}/status")
    public Order updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return orderService.updateStatus(id, Order.OrderStatus.valueOf(body.get("status")));
    }

    // Get AI optimized route for order
    @GetMapping("/{id}/route")
    public Map<String, Object> getRoute(@PathVariable Long id) {
        return orderService.getOptimizedRoute(id);
    }

    // Get flight logs for live tracking
    @GetMapping("/{id}/tracking")
    public List<FlightLog> getTracking(@PathVariable Long id) {
        return orderService.getFlightLogs(id);
    }

    // Log drone position
    @PostMapping("/{id}/log")
    public FlightLog logPosition(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return orderService.logPosition(id,
                Long.valueOf(body.get("droneId").toString()),
                Double.valueOf(body.get("lat").toString()),
                Double.valueOf(body.get("lng").toString()),
                Integer.valueOf(body.get("battery").toString()));
    }

    // Calculate distance between two points
    @GetMapping("/distance")
    public Map<String, Object> calcDistance(
            @RequestParam Double lat1, @RequestParam Double lng1,
            @RequestParam Double lat2, @RequestParam Double lng2,
            @RequestParam(defaultValue = "1.0") Double payload) {
        double dist = routeService.calculateDistance(lat1, lng1, lat2, lng2);
        int battery = routeService.estimateBatteryUsage(dist, payload, 10.0);
        double time = routeService.estimateFlightTime(dist);
        return Map.of("distanceKm", dist, "batteryUsage", battery, "estimatedTimeMin", time);
    }
}
