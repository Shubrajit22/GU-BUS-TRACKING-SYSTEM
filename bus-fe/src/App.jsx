import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { MapPin, Clock, Bus, Users, ArrowRight, Navigation, LogIn, User, Lock, Power, Send, ArrowLeft, PlayCircle, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- MOCK INITIAL DATA ---
const initialBusRoutes = [
  {
    id: 1,
    name: "Express Route 1: Campus Circle",
    from: "AT7 Boys Hall",
    to: "Chandmari",
    busId: "GU-01A-7865",
    driverAssigned: false,
    currentStopIndex: 0,
    status: "Offline",
    stops: [ { name: "AT7 Boys Hall" }, { name: "University Gate" }, { name: "Jalukbari Point" }, { name: "Maligaon Station" }, { name: "Kamakhya Temple" }, { name: "Fancy Bazaar" }, { name: "Paltan Bazaar" }, { name: "Chandmari" } ],
  },
  {
    id: 2,
    name: "City Connector 2: University to Downtown",
    from: "Jalukbari",
    to: "High Court",
    busId: "GU-02B-4412",
    driverAssigned: false,
    currentStopIndex: 0,
    status: "Offline",
    stops: [ { name: "Jalukbari" }, { name: "University Gate" }, { name: "RG Baruah College" }, { name: "Ganeshguri" }, { name: "Dispur" }, { name: "High Court" } ],
  }
];

const FAKE_DRIVER_CREDS = { username: 'driver', password: 'password123' };
const WEBSOCKET_URL = 'ws://localhost:5008';

// --- CENTRALIZED DATA & WEBSOCKET LOGIC (CONTEXT API) ---
const BusDataContext = createContext();

const BusDataProvider = ({ children }) => {
  const [busRoutes, setBusRoutes] = useState(initialBusRoutes);
  const ws = useRef(null);

  useEffect(() => {
    ws.current = new WebSocket(WEBSOCKET_URL);
    ws.current.onopen = () => console.log("WebSocket Connected");
    ws.current.onclose = () => console.log("WebSocket Disconnected");

    ws.current.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'route_update') {
        const updatedRoute = message.payload;
        // The backend is now the source of truth, so we always accept its state.
        setBusRoutes(prevRoutes =>
          prevRoutes.map(r => (r.id === updatedRoute.id ? updatedRoute : r))
        );
      }
    };

    return () => ws.current.close();
  }, []);

  // Generic function to send any message to the backend
  const sendMessage = (message) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    }
  };
  
  const value = { busRoutes, sendMessage, setBusRoutes };

  return <BusDataContext.Provider value={value}>{children}</BusDataContext.Provider>;
};

// --- DRIVER DASHBOARD (MODIFIED FOR AUTOMATIC JOURNEY) ---
const DriverDashboard = ({ user, onLogout }) => {
  const { busRoutes, sendMessage, setBusRoutes } = useContext(BusDataContext);
  const [assignedRouteId, setAssignedRouteId] = useState(null);

  const handleLogout = () => {
    if (assignedRoute) {
      handleEndJourney(true); // End journey on logout
    }
    onLogout();
  };

  const handleStartJourney = (route) => {
    setAssignedRouteId(route.id);
    sendMessage({ type: 'start_journey', payload: route });
  };
  
  const handleEndJourney = (isLoggingOut = false) => {
    const route = busRoutes.find(r => r.id === assignedRouteId);
    if (!route) return;

    sendMessage({ type: 'end_journey', payload: { routeId: route.id, route: route } });
    if(!isLoggingOut) {
      setAssignedRouteId(null);
    }
  };

  const handleStatusChange = (newStatus) => {
    const route = busRoutes.find(r => r.id === assignedRouteId);
    if (!route) return;
    
    // Optimistically update the local state for immediate feedback for the driver
    const updatedRoute = { ...route, status: newStatus };
    setBusRoutes(prevRoutes => prevRoutes.map(r => r.id === updatedRoute.id ? updatedRoute : r));

    // Send the manual update to the server to broadcast to everyone
    sendMessage({ type: 'manual_status_update', payload: updatedRoute });
  }

  const assignedRoute = busRoutes.find(r => r.id === assignedRouteId);
  const availableRoutes = busRoutes.filter(r => !r.driverAssigned);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AppHeader user={user} onLogout={handleLogout} />
      <main className="container mx-auto px-4 sm:px-6 py-12 flex-grow">
        <AnimatePresence mode="wait">
          {!assignedRoute ? (
            <motion.div key="selection" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Welcome, {user.name}!</h2>
              <p className="text-gray-600 mb-8">Please select a route to begin your journey.</p>
              {availableRoutes.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableRoutes.map((route, i) => (
                    <motion.div key={route.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                       <Card className="p-6 text-center flex flex-col h-full">
                         <h3 className="text-xl font-bold text-gray-800 mb-2">{route.name}</h3>
                         <p className="text-sm text-gray-500 mb-4">Bus ID: {route.busId}</p>
                         <div className="mt-auto">
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleStartJourney(route)} className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2">
                              <PlayCircle className="h-5 w-5"/> Start Journey
                            </motion.button>
                         </div>
                       </Card>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center"><h3 className="text-xl font-semibold text-gray-700">No available routes.</h3><p className="text-gray-500">All buses are currently assigned.</p></Card>
              )}
            </motion.div>
          ) : (
            <motion.div key="control" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex flex-wrap justify-between items-center mb-8 gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">Live Control Panel</h2>
                  <p className="text-gray-600">Controlling: <strong>{assignedRoute.name}</strong></p>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleEndJourney()} className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2">
                  <Power className="h-4 w-4" /> End Journey
                </motion.button>
              </div>
              <Card className="p-6 sm:p-8">
                <div className="grid md:grid-cols-2 gap-8">
                  {/* --- NEW LIVE STATUS VIEW --- */}
                  <div>
                    <h3 className="font-bold text-xl mb-4 text-gray-800">Journey Status</h3>
                    <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg text-center">
                        <div className="flex items-center justify-center gap-3 text-green-600 mb-2">
                            <Radio className="animate-pulse h-6 w-6"/>
                            <span className="text-2xl font-bold">Journey is Live</span>
                        </div>
                        <p className="text-gray-600">Location is broadcasting automatically.</p>
                        <hr className="my-4"/>
                        <div>
                            <p className="text-sm text-gray-500">Next Stop</p>
                            <p className="text-xl font-semibold text-indigo-700">
                            {assignedRoute.currentStopIndex < assignedRoute.stops.length - 1 
                                ? assignedRoute.stops[assignedRoute.currentStopIndex + 1].name
                                : 'End of Route'
                            }
                            </p>
                        </div>
                    </div>
                  </div>

                  {/* --- OPERATIONAL STATUS (MANUAL) --- */}
                  <div>
                    <h3 className="font-bold text-xl mb-4 text-gray-800">Manual Status Override</h3>
                    <div className="p-4 bg-gray-100 rounded-lg mb-4">
                      <p className="text-sm text-gray-500">Current Broadcasted Status</p>
                      <p className="text-2xl font-semibold">{assignedRoute.status}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => handleStatusChange('On Time')} className="bg-green-100 text-green-800 p-2 rounded-lg hover:bg-green-200 transition">On Time</button>
                      <button onClick={() => handleStatusChange('Delayed')} className="bg-yellow-100 text-yellow-800 p-2 rounded-lg hover:bg-yellow-200 transition">Delayed</button>
                      <button onClick={() => handleStatusChange('Heavy Traffic')} className="bg-orange-100 text-orange-800 p-2 rounded-lg hover:bg-orange-200 transition">Heavy Traffic</button>
                      <button onClick={() => handleStatusChange('Breakdown')} className="bg-red-100 text-red-800 p-2 rounded-lg hover:bg-red-200 transition">Breakdown</button>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <AppFooter />
    </div>
  );
};


// --- All other components remain the same ---
// Card, AppHeader, AppFooter, LoginChoicePage, DriverLoginPage,
// LandingPage, RouteListPage, TrackingPage, AppController, and BusTrackingApp
// are identical to the previous version and do not need to be changed.
// I've included them here for completeness so you can copy the whole file.
const Card = ({ children, className = '' }) => (
  <div className={`bg-white/80 backdrop-blur-md border border-gray-200/60 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 ${className}`}>
    {children}
  </div>
);

const AppHeader = ({ user, onLogout, onBack }) => (
  <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg shadow-sm">
    <div className="container mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        {onBack && (
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onBack} className="p-2 rounded-full hover:bg-gray-200/80" aria-label="Go back">
            <ArrowLeft className="h-5 w-5 text-gray-700" />
          </motion.button>
        )}
        <div className="flex items-center gap-3">
          <Bus className="h-10 w-10 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-800 tracking-tight">GU Bus Tracker</h1>
            <p className="text-sm text-gray-500">Gauhati University Transport</p>
          </div>
        </div>
      </div>
      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 hidden sm:block">
            {user.role === 'driver' ? <>Welcome, <strong className="font-semibold capitalize">{user.name}</strong>!</> : "Passenger View"}
          </span>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={onLogout} className="flex items-center gap-2 text-red-600 font-semibold text-sm bg-red-100 px-3 py-2 rounded-lg hover:bg-red-200 transition-colors">
            <Power className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
          </motion.button>
        </div>
      )}
    </div>
  </header>
);

const AppFooter = () => (
    <footer className="bg-gray-800 text-white mt-auto">
      <div className="container mx-auto px-6 py-8 text-center">
        <p>&copy; {new Date().getFullYear()} Gauhati University IT Department. All Rights Reserved.</p>
        <p className="text-sm text-gray-400 mt-2">Developed with ❤️ by Shubrajit & Midanka</p>
      </div>
    </footer>
);
const LoginChoicePage = ({ onChoice }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4">
    <div className="text-center mb-10">
      <div className="flex items-center justify-center gap-3 mb-2">
        <Bus className="h-12 w-12 text-indigo-600" />
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-800 tracking-tight">GU Bus Tracker</h1>
      </div>
      <p className="text-lg text-gray-600">The central transport hub of Gauhati University.</p>
    </div>
    <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-stretch">
      <motion.div whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }} className="cursor-pointer" onClick={() => onChoice('passenger')}>
        <Card className="p-8 h-full flex flex-col items-center justify-center text-center">
          <Users className="h-16 w-16 text-indigo-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">I am a Passenger</h2>
          <p className="text-gray-600 mb-6">View live bus locations and route information to plan your journey.</p>
          <div className="w-full bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg flex items-center justify-center gap-2">
            View Bus Routes <ArrowRight className="h-5 w-5"/>
          </div>
        </Card>
      </motion.div>
      <motion.div whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)" }} className="cursor-pointer" onClick={() => onChoice('driver')}>
        <Card className="p-8 h-full flex flex-col items-center justify-center text-center">
          <LogIn className="h-16 w-16 text-gray-700 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">I am a Driver</h2>
          <p className="text-gray-600 mb-6">Log in to manage your route and broadcast your live location.</p>
          <div className="w-full bg-gray-800 text-white font-bold py-3 px-6 rounded-lg shadow-lg flex items-center justify-center gap-2">
            Driver Login <ArrowRight className="h-5 w-5"/>
          </div>
        </Card>
      </motion.div>
    </div>
  </div>
);

const DriverLoginPage = ({ onLogin, onBack }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleDriverLogin = (e) => {
      e.preventDefault();
      if (username === FAKE_DRIVER_CREDS.username && password === FAKE_DRIVER_CREDS.password) {
        setError('');
        onLogin({ role: 'driver', name: 'Raju Das' });
      } else {
        setError('Invalid username or password.');
      }
    };
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 relative">
        <button onClick={onBack} className="absolute top-6 left-6 p-2 rounded-full hover:bg-gray-200 transition-colors z-10">
            <ArrowLeft className="h-6 w-6 text-gray-600"/>
        </button>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
            <Card className="p-8 sm:p-10">
                <div className="text-center mb-8">
                    <LogIn className="h-16 w-16 text-indigo-600 mx-auto mb-4" />
                    <h2 className="text-3xl font-bold text-gray-800">Driver Login</h2>
                    <p className="text-gray-600 mt-2">Manage your assigned route.</p>
                </div>
                <form onSubmit={handleDriverLogin}>
                    <div className="space-y-5">
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <input type="text" placeholder="Username (try 'driver')" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"/>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <input type="password" placeholder="Password (try 'password123')" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"/>
                        </div>
                    </div>
                    <AnimatePresence>
                      {error && 
                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-red-500 text-sm mt-4 text-center">{error}</motion.p>
                      }
                    </AnimatePresence>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="w-full mt-8 bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-indigo-700 transition-colors">
                        Login
                    </motion.button>
                </form>
            </Card>
        </motion.div>
      </div>
    )
};
const LandingPage = ({ user, onLogout, onNavigate }) => {
    const features = [ { icon: Clock, title: "Save Time", description: "Plan your day with precise ETAs. No more endless waiting." }, { icon: Navigation, title: "Live Tracking", description: "Watch your bus move in real-time on a map with GPS accuracy." }, { icon: Users, title: "Enhanced Experience", description: "Join thousands of students and staff enjoying a smarter commute." } ];
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 flex flex-col">
      <AppHeader user={user} onLogout={onLogout} />
      <main className="flex-grow">
          <section className="py-20 md:py-32">
          <div className="container mx-auto px-6 text-center">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <h2 className="text-4xl md:text-6xl font-extrabold text-gray-800 mb-6 leading-tight"> Your Commute, <span className="text-indigo-600">Smarter.</span> </h2>
              <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto mb-10"> Welcome to the official real-time bus tracking system for Gauhati University. Never miss your bus again. </p>
              <motion.button whileHover={{ scale: 1.05, boxShadow: "0px 10px 20px rgba(99, 102, 241, 0.25)" }} whileTap={{ scale: 0.95 }} onClick={() => onNavigate('routes')} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-10 rounded-full shadow-lg transition-all duration-300 transform flex items-center gap-2 mx-auto"> Find My Bus <ArrowRight className="h-5 w-5" /> </motion.button>
              </motion.div>
          </div>
          </section>
          <section className="py-20 bg-white">
          <div className="container mx-auto px-6">
              <h3 className="text-3xl font-bold text-center text-gray-800 mb-16">The Future of Campus Transit</h3>
              <div className="grid md:grid-cols-3 gap-8">
              {features.map((feature, i) => (
                  <motion.div key={feature.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }} className="text-center p-8 rounded-xl bg-gray-50 border border-gray-200">
                      <div className="inline-block p-4 bg-indigo-100 rounded-full mb-4"><feature.icon className="h-10 w-10 text-indigo-600" /></div>
                      <h4 className="text-2xl font-semibold mb-3 text-gray-800">{feature.title}</h4>
                      <p className="text-gray-600">{feature.description}</p>
                  </motion.div>
              ))}
              </div>
          </div>
          </section>
      </main>
      <AppFooter />
      </div>
    );
};
const RouteListPage = ({ user, onLogout, onNavigate, onSelectRoute }) => {
    const { busRoutes } = useContext(BusDataContext);
    const getStatusClass = (status) => {
        switch (status) {
            case 'On Time': return 'bg-green-100 text-green-800';
            case 'Offline': return 'bg-gray-100 text-gray-800';
            case 'Delayed': return 'bg-yellow-100 text-yellow-800';
            case 'Breakdown': return 'bg-red-100 text-red-800';
            default: return 'bg-orange-100 text-orange-800';
        }
    };

    return(
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AppHeader user={user} onLogout={onLogout} onBack={() => onNavigate('landing')} />
      <main className="container mx-auto px-4 sm:px-6 py-12 flex-grow">
        <h2 className="text-3xl font-bold text-gray-800 mb-8">Available Bus Routes</h2>
        <div className="grid lg:grid-cols-2 gap-8">
          {busRoutes.map((route, i) => (
            <motion.div key={route.id} className="group" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card className="p-6 h-full flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{route.name}</h3>
                    <p className="text-sm text-gray-500">Bus ID: {route.busId}</p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusClass(route.status)}`}>
                    {route.status}
                  </span>
                </div>
                <div className="space-y-3 mb-6 flex-grow">
                  <div className="flex items-center text-gray-700"><MapPin className="h-5 w-5 mr-3 text-green-500 flex-shrink-0" /><div><span className="font-semibold">From:</span> {route.from}</div></div>
                  <div className="flex items-center text-gray-700"><MapPin className="h-5 w-5 mr-3 text-red-500 flex-shrink-0" /><div><span className="font-semibold">To:</span> {route.to}</div></div>
                  <div className="flex items-center text-gray-700"><Clock className="h-5 w-5 mr-3 text-indigo-500 flex-shrink-0" /><div><span className="font-semibold">Stops:</span> {route.stops.length}</div></div>
                </div>
                <button onClick={() => { onSelectRoute(route); onNavigate('tracking'); }} disabled={!route.driverAssigned} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 group-hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center gap-2">
                  {route.driverAssigned ? 'Track Live' : 'Bus Offline'} <ArrowRight className="h-5 w-5"/>
                </button>
              </Card>
            </motion.div>
          ))}
        </div>
      </main>
      <AppFooter />
    </div>
)};
const TrackingPage = ({ user, onLogout, route, onNavigate }) => {
    if (!route || !route.driverAssigned) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <AppHeader user={user} onLogout={onLogout} onBack={() => onNavigate('routes')} />
                <main className="container mx-auto px-4 md:px-6 py-8 flex-grow flex items-center justify-center">
                    <Card className="p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-800">Route Offline</h2>
                        <p className="text-gray-600 mt-2">This bus is not currently broadcasting its location.</p>
                        <button onClick={() => onNavigate('routes')} className="mt-6 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg">Back to Routes</button>
                    </Card>
                </main>
                <AppFooter />
            </div>
        )
    }

    const { currentStopIndex } = route;
    const progressPercentage = (currentStopIndex / (route.stops.length - 1)) * 100;
    const currentStop = route.stops[currentStopIndex];
    const nextStop = route.stops[currentStopIndex + 1];
  
    const RouteProgressBar = () => (
      <div className="relative w-full my-8">
        <div className="absolute top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 rounded-full">
          <motion.div className="h-full bg-indigo-500 rounded-full" animate={{ width: `${progressPercentage}%` }} transition={{ type: 'spring', stiffness: 50, damping: 15 }} />
        </div>
        <motion.div className="absolute top-1/2 -translate-y-1/2 z-20" animate={{ left: `calc(${progressPercentage}% - 16px)` }} transition={{ type: 'spring', stiffness: 50, damping: 15 }}>
          <div className="p-1.5 bg-indigo-600 rounded-full shadow-lg"><Bus className="h-5 w-5 text-white" /></div>
        </motion.div>
        <div className="relative flex justify-between items-center">
          {route.stops.map((stop, index) => {
            const isPassed = index < currentStopIndex; const isCurrent = index === currentStopIndex;
            return (
              <div key={index} className="group flex flex-col items-center z-10">
                   <div className="absolute -top-10 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">{stop.name}</div>
                 <div className={`w-4 h-4 rounded-full border-4 transition-all duration-300 ${isCurrent ? 'bg-indigo-500 border-indigo-200 scale-125' : isPassed ? 'bg-green-500 border-green-200' : 'bg-white border-gray-300'}`}></div>
              </div>
            )
          })}
        </div>
      </div>
    );
  
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
          <AppHeader user={user} onLogout={onLogout} onBack={() => onNavigate('routes')} />
          <main className="container mx-auto px-4 md:px-6 py-8 flex-grow">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">{route.name}</h2>
              <p className="text-gray-500 mb-8">Bus ID: {route.busId}</p>
              <Card className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-800">Live Status</h3>
                  <div className="flex items-center text-green-600">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                    <span className="text-sm font-medium">Active</span>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Last Passed</p>
                    <p className="font-semibold text-lg text-gray-800">{currentStop.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Next Stop</p>
                    <p className="font-semibold text-lg text-indigo-600">{nextStop ? nextStop.name : 'Destination Reached'}</p>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mt-8 mb-2">Route Progress</h3>
                <RouteProgressBar />
              </Card>
          </main>
          <AppFooter />
      </div>
    );
};
const AppController = () => {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('loginChoice'); // loginChoice, driverLogin, landing, routes, tracking
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const { busRoutes } = useContext(BusDataContext);

  const handleLogin = (userCredentials) => {
    setUser(userCredentials);
    if(userCredentials.role === 'passenger') {
      setCurrentView('landing');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('loginChoice');
  };

  const handleLoginChoice = (choice) => {
    if (choice === 'passenger') {
      handleLogin({ role: 'passenger' });
    } else {
      setCurrentView('driverLogin');
    }
  };
  
  const handleSelectRoute = (route) => {
    setSelectedRouteId(route.id);
  };

  const renderContent = () => {
    if (!user) {
        switch (currentView) {
            case 'driverLogin':
                return <DriverLoginPage onLogin={handleLogin} onBack={() => setCurrentView('loginChoice')} />;
            case 'loginChoice':
            default:
                return <LoginChoicePage onChoice={handleLoginChoice} />;
        }
    }
    
    if (user.role === 'driver') {
      return <DriverDashboard user={user} onLogout={handleLogout} />;
    }

    if (user.role === 'passenger') {
      const selectedRoute = busRoutes.find(r => r.id === selectedRouteId);
      switch (currentView) {
        case 'routes':
          return <RouteListPage user={user} onLogout={handleLogout} onNavigate={setCurrentView} onSelectRoute={handleSelectRoute} />;
        case 'tracking':
          return <TrackingPage user={user} onLogout={handleLogout} route={selectedRoute} onNavigate={setCurrentView} />;
        case 'landing':
        default:
          return <LandingPage user={user} onLogout={handleLogout} onNavigate={setCurrentView} />;
      }
    }
  };

  return (
    <div style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23dbeafe' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`}}>
        <AnimatePresence mode="wait">
            <motion.div 
              key={user ? user.role + currentView + (selectedRouteId || '') : currentView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
        </AnimatePresence>
    </div>
  );
};
export default function BusTrackingApp() {
  return (
    <BusDataProvider>
      <AppController />
    </BusDataProvider>
  )
}