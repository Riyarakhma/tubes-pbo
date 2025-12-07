// src/services/supabaseService.js
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase credentials missing! Check your .env file');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ===== BUS OPERATIONS =====

export const busService = {
  // Get all active buses dengan location terbaru
  async getActiveBuses() {
    const { data, error } = await supabase
      .from('active_buses_view')
      .select('*')
      .order('last_update', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Get single bus detail
  async getBusById(busId) {
    const { data, error } = await supabase
      .from('buses')
      .select(`
        *,
        driver:users(*),
        current_location:bus_locations(*)
      `)
      .eq('id', busId)
      .single();
    
    if (error) throw error;
    return data;
  },

  // Update bus location (untuk driver app)
  async updateBusLocation(busId, location) {
    const { data, error } = await supabase
      .from('bus_locations')
      .insert({
        bus_id: busId,
        latitude: location.lat,
        longitude: location.lng,
        speed: location.speed || 0,
        heading: location.heading || 0,
        accuracy: location.accuracy || 10,
        location: `POINT(${location.lng} ${location.lat})` // PostGIS format
      });
    
    if (error) throw error;
    return data;
  },

  // Subscribe ke real-time bus location updates
  subscribeToBusLocations(callback) {
    return supabase
      .channel('bus_locations')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'bus_locations' 
        }, 
        (payload) => {
          callback(payload.new);
        }
      )
      .subscribe();
  }
};

// ===== TRIP OPERATIONS =====

export const tripService = {
  // Get active trips
  async getActiveTrips() {
    const { data, error } = await supabase
      .from('trips')
      .select(`
        *,
        bus:buses(*),
        route:routes(*)
      `)
      .eq('status', 'in_progress')
      .order('actual_departure', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Create new trip (saat bus mulai jalan)
  async startTrip(tripData) {
    const { data, error } = await supabase
      .from('trips')
      .insert({
        bus_id: tripData.busId,
        route_id: tripData.routeId,
        schedule_id: tripData.scheduleId,
        scheduled_departure: tripData.scheduledDeparture,
        actual_departure: new Date().toISOString(),
        status: 'in_progress'
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Complete trip
  async completeTrip(tripId, actualArrival, passengerCount) {
    const { data, error } = await supabase
      .from('trips')
      .update({
        actual_arrival: actualArrival,
        passenger_count: passengerCount,
        status: 'completed'
      })
      .eq('id', tripId)
      .select()
      .single();
    
    if (error) throw error;
    
    // Calculate delay
    const trip = data;
    if (trip.scheduled_arrival && trip.actual_arrival) {
      const delay = Math.round(
        (new Date(trip.actual_arrival) - new Date(trip.scheduled_arrival)) / 60000
      );
      
      await supabase
        .from('trips')
        .update({ delay_minutes: delay })
        .eq('id', tripId);
    }
    
    return data;
  }
};

// ===== ETA PREDICTION OPERATIONS =====

export const etaService = {
  // Save AI prediction
  async savePrediction(predictionData) {
    const { data, error } = await supabase
      .from('eta_predictions')
      .insert({
        trip_id: predictionData.tripId,
        bus_id: predictionData.busId,
        from_location: `POINT(${predictionData.fromLng} ${predictionData.fromLat})`,
        to_location: `POINT(${predictionData.toLng} ${predictionData.toLat})`,
        predicted_eta: predictionData.eta,
        confidence_score: predictionData.confidence,
        traffic_condition: predictionData.trafficCondition,
        factors: predictionData.factors
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Update dengan actual arrival (untuk ML training)
  async updatePredictionActual(predictionId, actualArrival) {
    const { data: prediction } = await supabase
      .from('eta_predictions')
      .select('predicted_eta, predicted_at')
      .eq('id', predictionId)
      .single();
    
    if (prediction) {
      const error = Math.round(
        (new Date(actualArrival) - new Date(prediction.predicted_at)) / 60000 
        - prediction.predicted_eta
      );
      
      await supabase
        .from('eta_predictions')
        .update({
          actual_arrival: actualArrival,
          prediction_error: error
        })
        .eq('id', predictionId);
    }
  },

  // Get historical predictions untuk ML training
  async getHistoricalPredictions(limit = 1000) {
    const { data, error } = await supabase
      .from('eta_predictions')
      .select('*')
      .not('actual_arrival', 'is', null)
      .order('predicted_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data;
  }
};

// ===== ANOMALY OPERATIONS =====

export const anomalyService = {
  // Create anomaly alert
  async createAnomaly(anomalyData) {
    const { data, error } = await supabase
      .from('anomalies')
      .insert({
        bus_id: anomalyData.busId,
        trip_id: anomalyData.tripId,
        type: anomalyData.type,
        severity: anomalyData.severity,
        description: anomalyData.description,
        detected_value: anomalyData.detectedValue,
        threshold_value: anomalyData.thresholdValue
      })
      .select()
      .single();
    
    if (error) throw error;
    
    // Send notification ke admin
    await notificationService.sendToAdmins({
      title: `⚠️ ${anomalyData.severity.toUpperCase()} Anomaly`,
      message: anomalyData.description,
      type: 'anomaly',
      related_bus_id: anomalyData.busId
    });
    
    return data;
  },

  // Get unresolved anomalies
  async getUnresolvedAnomalies() {
    const { data, error } = await supabase
      .from('anomalies')
      .select(`
        *,
        bus:buses(plate_number),
        trip:trips(*)
      `)
      .eq('is_resolved', false)
      .order('detected_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  // Resolve anomaly
  async resolveAnomaly(anomalyId, userId, notes) {
    const { data, error } = await supabase
      .from('anomalies')
      .update({
        is_resolved: true,
        resolved_at: new Date().toISOString(),
        resolved_by: userId,
        resolution_notes: notes
      })
      .eq('id', anomalyId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// ===== NOTIFICATION OPERATIONS =====

export const notificationService = {
  // Send notification to user
  async sendNotification(userId, notificationData) {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        title: notificationData.title,
        message: notificationData.message,
        type: notificationData.type,
        related_bus_id: notificationData.related_bus_id,
        related_trip_id: notificationData.related_trip_id
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Send to all admins
  async sendToAdmins(notificationData) {
    const { data: admins } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin');
    
    const notifications = admins.map(admin => ({
      user_id: admin.id,
      ...notificationData
    }));
    
    const { data, error } = await supabase
      .from('notifications')
      .insert(notifications);
    
    if (error) throw error;
    return data;
  },

  // Get user notifications
  async getUserNotifications(userId) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    return data;
  },

  // Mark as read
  async markAsRead(notificationId) {
    const { data, error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString()
      })
      .eq('id', notificationId);
    
    if (error) throw error;
    return data;
  },

  // Subscribe to real-time notifications
  subscribeToNotifications(userId, callback) {
    return supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          callback(payload.new);
        }
      )
      .subscribe();
  }
};

// ===== ANALYTICS OPERATIONS =====

export const analyticsService = {
  // Get daily statistics
  async getDailyStats(date) {
    const { data, error } = await supabase
      .from('trip_statistics_view')
      .select('*')
      .eq('date', date);
    
    if (error) throw error;
    return data;
  },

  // Get bus performance
  async getBusPerformance(busId, days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .eq('bus_id', busId)
      .gte('actual_departure', startDate.toISOString())
      .not('actual_arrival', 'is', null);
    
    if (error) throw error;
    
    // Calculate metrics
    const totalTrips = data.length;
    const onTimeTrips = data.filter(t => t.delay_minutes <= 5).length;
    const avgDelay = data.reduce((sum, t) => sum + (t.delay_minutes || 0), 0) / totalTrips;
    const avgPassengers = data.reduce((sum, t) => sum + (t.passenger_count || 0), 0) / totalTrips;
    
    return {
      totalTrips,
      onTimeTrips,
      delayedTrips: totalTrips - onTimeTrips,
      onTimePercentage: (onTimeTrips / totalTrips * 100).toFixed(1),
      avgDelay: avgDelay.toFixed(1),
      avgPassengers: avgPassengers.toFixed(0)
    };
  },

  // Get route popularity
  async getRoutePopularity() {
    const { data, error } = await supabase
      .from('trips')
      .select('route_id, routes(name), passenger_count')
      .not('actual_arrival', 'is', null);
    
    if (error) throw error;
    
    // Group by route
    const routeStats = {};
    data.forEach(trip => {
      const routeId = trip.route_id;
      if (!routeStats[routeId]) {
        routeStats[routeId] = {
          name: trip.routes.name,
          trips: 0,
          totalPassengers: 0
        };
      }
      routeStats[routeId].trips++;
      routeStats[routeId].totalPassengers += trip.passenger_count || 0;
    });
    
    return Object.values(routeStats);
  }
};

// ===== UTILITY FUNCTIONS =====

export const utils = {
  // Get nearest buses untuk user
  async getNearestBuses(userLat, userLng, limit = 5) {
    const { data, error } = await supabase
      .rpc('get_nearest_buses', {
        user_lat: userLat,
        user_lng: userLng,
        limit_count: limit
      });
    
    if (error) throw error;
    return data;
  },

  // Check database connection
  async testConnection() {
    try {
      const { data, error } = await supabase
        .from('buses')
        .select('count')
        .limit(1);
      
      if (error) throw error;
      console.log('✅ Supabase connection successful!');
      return true;
    } catch (error) {
      console.error('❌ Supabase connection failed:', error);
      return false;
    }
  }
};

export default {
  busService,
  tripService,
  etaService,
  anomalyService,
  notificationService,
  analyticsService,
  utils
};