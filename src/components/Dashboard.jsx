// src/components/Dashboard.jsx
import { Bus, Users, Clock, AlertTriangle } from 'lucide-react';

const Dashboard = () => {
  const stats = {
    totalBuses: 4,
    activeBuses: 3,
    totalPassengers: 127,
    averageDelay: 8
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <Bus className="w-8 h-8 text-blue-600" />
            <span className="text-green-600 text-sm font-medium">
              {stats.activeBuses}/{stats.totalBuses} Active
            </span>
          </div>
          <h3 className="text-2xl font-bold text-gray-800">{stats.totalBuses}</h3>
          <p className="text-gray-600 text-sm">Total Buses</p>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <Users className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800">{stats.totalPassengers}</h3>
          <p className="text-gray-600 text-sm">Passengers Today</p>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800">{stats.averageDelay} min</h3>
          <p className="text-gray-600 text-sm">Average Delay</p>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800">0</h3>
          <p className="text-gray-600 text-sm">Active Alerts</p>
        </div>
      </div>

      {/* Info */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-bold mb-4">Welcome to Admin Dashboard</h2>
        <p className="text-gray-600">
          Dashboard fitur lengkap sedang dalam pengembangan. 
          Akan tersedia: Real-time analytics, AI insights, dan route management.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;