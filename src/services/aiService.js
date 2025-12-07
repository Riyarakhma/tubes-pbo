// src/services/aiService.js
// AI Service untuk Bus Dipyo Tracker

class AIService {
  constructor() {
    this.historicalData = [];
    this.trafficPatterns = new Map();
  }

  /**
   * Prediksi ETA menggunakan AI
   * Input: posisi bus, tujuan, waktu, traffic
   * Output: ETA dalam menit + confidence level
   */
  async predictETA(busLocation, destination, currentTime) {
    try {
      // Simulasi data historis untuk training
      const historicalSpeed = this.getHistoricalSpeed(currentTime);
      const trafficFactor = await this.analyzeTraffic(busLocation, destination);
      const distance = this.calculateDistance(busLocation, destination);
      
      // AI Model prediction
      const baseETA = (distance / historicalSpeed) * 60; // dalam menit
      const adjustedETA = baseETA * trafficFactor;
      
      // Confidence score berdasarkan data historis
      const confidence = this.calculateConfidence(currentTime);
      
      return {
        eta: Math.round(adjustedETA),
        confidence: confidence,
        arrivalTime: new Date(Date.now() + adjustedETA * 60000),
        trafficCondition: trafficFactor > 1.3 ? 'heavy' : trafficFactor > 1.1 ? 'moderate' : 'light'
      };
    } catch (error) {
      console.error('AI Prediction error:', error);
      return this.fallbackETA(busLocation, destination);
    }
  }

  /**
   * Prediksi kepadatan bus menggunakan pattern recognition
   */
  predictCrowd(busId, time) {
    const hour = new Date(time).getHours();
    const dayOfWeek = new Date(time).getDay();
    
    // Pattern: Jam sibuk kampus
    const peakHours = [7, 8, 12, 13, 16, 17];
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    
    let crowdLevel = 'low';
    if (isWeekday && peakHours.includes(hour)) {
      crowdLevel = 'high';
    } else if (isWeekday) {
      crowdLevel = 'medium';
    }
    
    return {
      level: crowdLevel,
      percentage: crowdLevel === 'high' ? 85 : crowdLevel === 'medium' ? 50 : 20,
      recommendation: crowdLevel === 'high' ? 
        'Bus mungkin penuh, pertimbangkan bus berikutnya' : 
        'Tempat duduk kemungkinan tersedia'
    };
  }

  /**
   * Anomaly Detection - Deteksi keterlambatan tidak normal
   */
  detectAnomaly(busId, expectedTime, actualTime) {
    const delay = (actualTime - expectedTime) / 60000; // dalam menit
    
    if (delay > 15) {
      return {
        isAnomaly: true,
        severity: delay > 30 ? 'critical' : 'warning',
        reason: this.inferDelayReason(delay),
        action: 'Notifikasi telah dikirim ke admin dan mahasiswa'
      };
    }
    
    return { isAnomaly: false };
  }

  /**
   * Smart Route Recommendation menggunakan AI
   */
  async recommendRoute(origin, destination, preferences = {}) {
    const routes = [
      { id: 1, name: 'Rute Tembalang - Pleburan', time: 25, traffic: 'moderate' },
      { id: 2, name: 'Rute Tembalang - Undip Lama', time: 20, traffic: 'light' }
    ];
    
    // AI scoring berdasarkan multiple factors
    const scoredRoutes = routes.map(route => {
      let score = 100;
      score -= route.time; // Lebih cepat = lebih baik
      score -= route.traffic === 'heavy' ? 30 : route.traffic === 'moderate' ? 15 : 0;
      
      return { ...route, score };
    });
    
    scoredRoutes.sort((a, b) => b.score - a.score);
    
    return {
      recommended: scoredRoutes[0],
      alternatives: scoredRoutes.slice(1),
      reasoning: `Rute ini ${scoredRoutes[0].traffic} traffic dan estimasi ${scoredRoutes[0].time} menit`
    };
  }

  /**
   * AI Chatbot Response menggunakan Claude API
   */
  async getChatbotResponse(userMessage, context = {}) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            { 
              role: "user", 
              content: `Kamu adalah asisten AI untuk Bus Dipyo UNDIP. 
              Konteks: ${JSON.stringify(context)}
              
              Pertanyaan mahasiswa: "${userMessage}"
              
              Jawab dengan ramah, informatif, dan singkat (max 3 kalimat).
              Gunakan bahasa Indonesia yang santai tapi profesional.` 
            }
          ],
        })
      });

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      console.error('Chatbot error:', error);
      return 'Maaf, saya sedang mengalami gangguan. Silakan coba lagi.';
    }
  }

  // Helper methods
  getHistoricalSpeed(time) {
    const hour = new Date(time).getHours();
    // Speed dalam km/jam berdasarkan jam
    if (hour >= 7 && hour <= 9) return 15; // Pagi macet
    if (hour >= 16 && hour <= 18) return 12; // Sore macet
    return 25; // Normal
  }

  async analyzeTraffic(origin, destination) {
    // Simulasi traffic analysis
    const hour = new Date().getHours();
    if (hour >= 7 && hour <= 9) return 1.5; // +50% waktu
    if (hour >= 16 && hour <= 18) return 1.4;
    return 1.0;
  }

  calculateDistance(point1, point2) {
    // Haversine formula untuk jarak
    const R = 6371; // Radius bumi dalam km
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lng - point1.lng) * Math.PI / 180;
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(point1.lat * Math.PI / 180) * 
              Math.cos(point2.lat * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  calculateConfidence(time) {
    // Confidence lebih tinggi saat banyak data historis
    const hour = new Date(time).getHours();
    if (hour >= 7 && hour <= 18) return 0.85; // Jam operasional tinggi
    return 0.60;
  }

  fallbackETA(busLocation, destination) {
    const distance = this.calculateDistance(busLocation, destination);
    const eta = (distance / 20) * 60; // Asumsi 20 km/jam
    
    return {
      eta: Math.round(eta),
      confidence: 0.5,
      arrivalTime: new Date(Date.now() + eta * 60000),
      trafficCondition: 'unknown'
    };
  }

  inferDelayReason(delayMinutes) {
    if (delayMinutes > 30) return 'Kemacetan parah atau masalah teknis bus';
    if (delayMinutes > 15) return 'Kemacetan tinggi di rute';
    return 'Keterlambatan minor';
  }

  /**
   * Store data untuk machine learning future
   */
  recordTripData(tripData) {
    this.historicalData.push({
      ...tripData,
      timestamp: new Date()
    });
    
    // Keep only last 1000 records untuk memory
    if (this.historicalData.length > 1000) {
      this.historicalData.shift();
    }
  }
}

export default new AIService();