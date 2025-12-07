// src/App.jsx
import { useState } from 'react';
import { Bot, LayoutDashboard, Map, User, Menu, X } from 'lucide-react';
import LiveMap from './components/LiveMap';
import AIAssistant from './components/AIAssistant';
import Dashboard from './components/Dashboard';

function App() {
  const [currentView, setCurrentView] = useState('map');
  const [userRole, setUserRole] = useState('student');
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-md z-20 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-600 to-blue-500 p-2 rounded-lg shadow-lg">
                <Map className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-800">Bus Dipyo Tracker</h1>
                <p className="text-xs text-gray-500">UNDIP Smart Transport</p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => setCurrentView('map')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  currentView === 'map'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Map className="w-5 h-5" />
                <span className="font-medium">Live Map</span>
              </button>

              {userRole === 'admin' && (
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                    currentView === 'dashboard'
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <LayoutDashboard className="w-5 h-5" />
                  <span className="font-medium">Dashboard</span>
                </button>
              )}

              {/* Role Switcher */}
              <select
                value={userRole}
                onChange={(e) => {
                  setUserRole(e.target.value);
                  if (e.target.value === 'admin') setCurrentView('dashboard');
                  else setCurrentView('map');
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="student">👨‍🎓 Mahasiswa</option>
                <option value="admin">👔 Admin</option>
              </select>

              {/* Profile */}
              <button className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition">
                <User className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile Menu */}
          {showMobileMenu && (
            <div className="md:hidden pb-4 border-t mt-2 pt-4">
              <div className="space-y-2">
                <button
                  onClick={() => {
                    setCurrentView('map');
                    setShowMobileMenu(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    currentView === 'map'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Map className="w-5 h-5" />
                  <span className="font-medium">Live Map</span>
                </button>

                {userRole === 'admin' && (
                  <button
                    onClick={() => {
                      setCurrentView('dashboard');
                      setShowMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                      currentView === 'dashboard'
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    <span className="font-medium">Dashboard</span>
                  </button>
                )}

                <select
                  value={userRole}
                  onChange={(e) => {
                    setUserRole(e.target.value);
                    if (e.target.value === 'admin') setCurrentView('dashboard');
                    else setCurrentView('map');
                    setShowMobileMenu(false);
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                >
                  <option value="student">👨‍🎓 Mahasiswa</option>
                  <option value="admin">👔 Admin</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {currentView === 'map' && <LiveMap />}
        {currentView === 'dashboard' && (
          <div className="h-full overflow-y-auto">
            <Dashboard />
          </div>
        )}
      </main>

      {/* AI Assistant FAB - Only for students on map view */}
      {userRole === 'student' && currentView === 'map' && (
        <button
          onClick={() => setShowAIAssistant(true)}
          className="fixed bottom-6 right-6 bg-gradient-to-br from-blue-600 to-blue-500 text-white p-4 rounded-full shadow-2xl hover:shadow-3xl transition-all hover:scale-110 z-40 group"
          aria-label="Open AI Assistant"
        >
          <Bot className="w-7 h-7" />
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center animate-pulse shadow-lg">
            AI
          </span>
          
          {/* Tooltip */}
          <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block">
            <div className="bg-gray-800 text-white text-sm px-3 py-2 rounded-lg whitespace-nowrap shadow-lg">
              Tanya AI Assistant
            </div>
          </div>
        </button>
      )}

      {/* AI Assistant Modal */}
      {showAIAssistant && (
        <AIAssistant onClose={() => setShowAIAssistant(false)} />
      )}

      {/* Status Bar */}
      <div className="bg-white border-t px-4 py-2 flex items-center justify-between text-xs text-gray-500 flex-shrink-0">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          System Online
        </span>
        <span>{currentView === 'map' ? '🗺️ Live Tracking' : '📊 Analytics'}</span>
      </div>
    </div>
  );
}

export default App;