// src/components/LiveMap.jsx
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import { Bus, Clock, Users, MapPin, Navigation } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const LiveMap = () => {
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const UNDIP_CENTER = [-7.055, 110.434];

  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      const mockBuses = [
        {
          id: 1,
          plateNumber: 'H 1234 AB',
          lat: -7.050,
          lng: 110.436,
          status: 'active',
          passengers: 32,
          capacity: 40,
          driver: 'Pak Budi',
          eta: 5,
          nextStop: 'Gate UNDIP'
        },
        {
          id: 2,
          plateNumber: 'H 5678 CD',
          lat: -7.045,
          lng: 110.440,
          status: 'active',
          passengers: 15,
          capacity: 40,
          driver: 'Pak Joko',
          eta: 8,
          nextStop: 'Simpang Lima'
        },
        {
          id: 3,
          plateNumber: 'H 9101 EF',
          lat: -7.058,
          lng: 110.438,
          status: 'active',
          passengers: 28,
          capacity: 40,
          driver: 'Pak Ahmad',
          eta: 12,
          nextStop: 'Pleburan'
        }
      ];
      
      setBuses(mockBuses);
      setIsLoading(false);
    }, 1000);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Map Container */}
      <MapContainer
        center={UNDIP_CENTER}
        zoom={13}
        className="h-full w-full z-0"
        zoomControl={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {/* UNDIP Center Circle */}
        <Circle
          center={UNDIP_CENTER}
          radius={500}
          pathOptions={{
            color: '#3b82f6',
            fillColor: '#3b82f6',
            fillOpacity: 0.1
          }}
        />

        {/* Bus Markers */}
        {buses.map((bus) => (
          <Marker
            key={bus.id}
            position={[bus.lat, bus.lng]}
            eventHandlers={{
              click: () => setSelectedBus(bus)
            }}
          >
            <Popup>
              <div className="p-2 min-w-[200px]">
                <h3 className="font-bold text-lg mb-2 text-blue-600">
                  Bus {bus.plateNumber}
                </h3>
                <div className="space-y-1 text-sm">
                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>{bus.passengers}/{bus.capacity} passengers</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Navigation className="w-4 h-4" />
                    <span>Driver: {bus.driver}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    <span>Next: {bus.nextStop}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span className="font-bold text-blue-600">ETA: {bus.eta} min</span>
                  </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Bus Info Cards Overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-10 p-4 pointer-events-none">
        <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-2xl p-4 pointer-events-auto max-h-64 overflow-y-auto">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
            <Bus className="w-5 h-5 text-blue-600" />
            Active Buses ({buses.length})
          </h3>
          <div className="space-y-2">
            {buses.map((bus) => (
              <div
                key={bus.id}
                onClick={() => setSelectedBus(bus)}
                className={`p-3 rounded-lg cursor-pointer transition-all ${
                  selectedBus?.id === bus.id
                    ? 'bg-blue-100 border-2 border-blue-500'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600 p-2 rounded-full">
                      <Bus className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">{bus.plateNumber}</h4>
                      <p className="text-xs text-gray-500">{bus.nextStop}</p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-blue-600 font-bold">
                      <Clock className="w-4 h-4" />
                      <span>{bus.eta} min</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <Users className="w-3 h-3" />
                      <span>{bus.passengers}/{bus.capacity}</span>
                    </div>
                  </div>
                </div>

                {/* Occupancy Bar */}
                <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      bus.passengers / bus.capacity > 0.8
                        ? 'bg-red-500'
                        : bus.passengers / bus.capacity > 0.5
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${(bus.passengers / bus.capacity) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute top-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3 text-xs">
        <h4 className="font-bold mb-2">Legend</h4>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span>Half Full</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span>Nearly Full</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMap;