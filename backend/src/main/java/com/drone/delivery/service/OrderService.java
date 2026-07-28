package com.drone.delivery.service;

import com.drone.delivery.model.*;
import com.drone.delivery.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final DroneRepository droneRepository;
    private final FlightLogRepository flightLogRepository;
    private final RouteOptimizationService routeService;

    public Order createOrder(Order order) {
        double distance = routeService.calculateDistance(
                order.getPickupLat(), order.getPickupLng(),
                order.getDeliveryLat(), order.getDeliveryLng());
        order.setEstimatedDistanceKm(distance);
        int batteryUsage = routeService.estimateBatteryUsage(distance, order.getPackageWeightKg(), 10.0);
        order.setEstimatedBatteryUsage(batteryUsage);
        return orderRepository.save(order);
    }

    public Order assignDrone(Long orderId, Long droneId) {
        Order order = getOrderById(orderId);
        Drone drone = droneRepository.findById(droneId)
                .orElseThrow(() -> new RuntimeException("Drone not found"));
        order.setDrone(drone);
        order.setStatus(Order.OrderStatus.ASSIGNED);
        drone.setStatus(Drone.DroneStatus.IN_FLIGHT);
        droneRepository.save(drone);
        return orderRepository.save(order);
    }

    public Order updateStatus(Long orderId, Order.OrderStatus status) {
        Order order = getOrderById(orderId);
        order.setStatus(status);
        if (status == Order.OrderStatus.DELIVERED) {
            order.setDeliveredAt(LocalDateTime.now());
            if (order.getDrone() != null) {
                Drone drone = order.getDrone();
                drone.setStatus(Drone.DroneStatus.AVAILABLE);
                int newBattery = Math.max(0, drone.getBatteryLevel() - order.getEstimatedBatteryUsage());
                drone.setBatteryLevel(newBattery);
                droneRepository.save(drone);
            }
        }
        return orderRepository.save(order);
    }

    public Order getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));
    }

    public List<Order> getAllOrders() { return orderRepository.findAll(); }

    public List<Order> getOrdersByCustomer(Long customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    // Log drone position during flight
    public FlightLog logPosition(Long orderId, Long droneId, Double lat, Double lng, Integer battery) {
        FlightLog log = new FlightLog();
        log.setOrder(getOrderById(orderId));
        Drone drone = droneRepository.findById(droneId).orElseThrow();
        log.setDrone(drone);
        log.setLat(lat);
        log.setLng(lng);
        log.setBatteryLevel(battery);
        drone.setCurrentLat(lat);
        drone.setCurrentLng(lng);
        droneRepository.save(drone);
        return flightLogRepository.save(log);
    }

    public List<FlightLog> getFlightLogs(Long orderId) {
        return flightLogRepository.findByOrderIdOrderByTimestampAsc(orderId);
    }

    // Get optimized route for an order
    public Map<String, Object> getOptimizedRoute(Long orderId) {
        Order order = getOrderById(orderId);
        List<double[]> waypoints = routeService.generateOptimizedRoute(
                order.getPickupLat(), order.getPickupLng(),
                order.getDeliveryLat(), order.getDeliveryLng(),
                order.getPackageWeightKg(), 10.0, 90.0);

        String strategy = order.getDrone() != null
                ? routeService.recommendStrategy(order.getPackageWeightKg(),
                    order.getEstimatedDistanceKm(), order.getDrone().getBatteryLevel())
                : "STANDARD";

        Map<String, Object> result = new HashMap<>();
        result.put("waypoints", waypoints);
        result.put("distanceKm", order.getEstimatedDistanceKm());
        result.put("estimatedTimeMin", routeService.estimateFlightTime(order.getEstimatedDistanceKm()));
        result.put("batteryUsage", order.getEstimatedBatteryUsage());
        result.put("strategy", strategy);
        return result;
    }
}
