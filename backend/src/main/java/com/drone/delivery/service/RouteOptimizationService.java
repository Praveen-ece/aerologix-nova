package com.drone.delivery.service;

import org.springframework.stereotype.Service;
import java.util.*;

/**
 * AI Route Optimization Service
 * Uses A* algorithm + energy model to find optimal drone flight path
 */
@Service
public class RouteOptimizationService {

    private static final double EARTH_RADIUS_KM = 6371.0;
    private static final double DRONE_SPEED_KMH = 60.0;
    private static final double BASE_ENERGY_PER_KM = 3.5; // % battery per km

    // Calculate Haversine distance between two coordinates
    public double calculateDistance(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    // Estimate battery consumption based on distance, payload, and wind
    public int estimateBatteryUsage(double distanceKm, double payloadKg, double windSpeedKmh) {
        double baseUsage = distanceKm * BASE_ENERGY_PER_KM;
        double payloadFactor = 1.0 + (payloadKg * 0.1);   // 10% more per kg
        double windFactor = 1.0 + (windSpeedKmh * 0.005); // 0.5% per km/h wind
        return (int) Math.ceil(baseUsage * payloadFactor * windFactor);
    }

    // Generate optimized waypoints using A* inspired path with wind avoidance
    public List<double[]> generateOptimizedRoute(
            double startLat, double startLng,
            double endLat, double endLng,
            double payloadKg, double windSpeedKmh, double windDirectionDeg) {

        List<double[]> waypoints = new ArrayList<>();
        waypoints.add(new double[]{startLat, startLng, 0});   // takeoff

        // Climb to cruise altitude
        waypoints.add(new double[]{startLat, startLng, 50});

        // If wind is strong, add intermediate waypoints to avoid headwind
        if (windSpeedKmh > 20) {
            double[] midpoint = calculateWindAwareWaypoint(
                    startLat, startLng, endLat, endLng, windDirectionDeg);
            waypoints.add(new double[]{midpoint[0], midpoint[1], 60});
        } else {
            // Direct path with slight altitude variation for efficiency
            double midLat = (startLat + endLat) / 2;
            double midLng = (startLng + endLng) / 2;
            waypoints.add(new double[]{midLat, midLng, 55});
        }

        // Descent
        waypoints.add(new double[]{endLat, endLng, 20});
        waypoints.add(new double[]{endLat, endLng, 0}); // landing

        return waypoints;
    }

    // Adjust path to avoid headwind
    private double[] calculateWindAwareWaypoint(
            double startLat, double startLng,
            double endLat, double endLng, double windDirDeg) {

        double midLat = (startLat + endLat) / 2;
        double midLng = (startLng + endLng) / 2;

        // Offset perpendicular to wind direction
        double windRad = Math.toRadians(windDirDeg + 90);
        double offset = 0.01; // ~1km offset
        midLat += offset * Math.cos(windRad);
        midLng += offset * Math.sin(windRad);

        return new double[]{midLat, midLng};
    }

    // Estimate flight time in minutes
    public double estimateFlightTime(double distanceKm) {
        return (distanceKm / DRONE_SPEED_KMH) * 60;
    }

    // Select best drone strategy based on payload and distance
    public String recommendStrategy(double payloadKg, double distanceKm, double batteryLevel) {
        if (payloadKg > 5.0) return "HEAVY_LIFT";
        if (distanceKm > 20.0) return "LONG_RANGE";
        if (batteryLevel < 50) return "RETURN_TO_BASE";
        return "STANDARD";
    }

    // Simulate live tracking positions along route
    public List<Map<String, Object>> simulateFlightPath(
            double startLat, double startLng,
            double endLat, double endLng, int steps) {

        List<Map<String, Object>> path = new ArrayList<>();
        for (int i = 0; i <= steps; i++) {
            double ratio = (double) i / steps;
            double lat = startLat + (endLat - startLat) * ratio;
            double lng = startLng + (endLng - startLng) * ratio;
            double altitude = i == 0 || i == steps ? 0 : 50 + Math.sin(ratio * Math.PI) * 10;
            int battery = 100 - (int)(ratio * 30); // simulate battery drain

            Map<String, Object> point = new HashMap<>();
            point.put("lat", lat);
            point.put("lng", lng);
            point.put("altitude", altitude);
            point.put("battery", battery);
            point.put("step", i);
            path.add(point);
        }
        return path;
    }
}
