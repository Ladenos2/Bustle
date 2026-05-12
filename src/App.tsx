import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from './hooks/useAuth';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { collection, onSnapshot, query, addDoc, serverTimestamp, doc, updateDoc, increment, setDoc, where } from 'firebase/firestore';
import { Vehicle, LiveLocation } from './types';
import { KNUST_CENTER, PREMIUM_RIDE_COST, ECO_REWARD_POINTS } from './constants';
import { Vehicle3DMarker } from './components/Vehicle3DMarker';
import { BusInterior } from './components/BusInterior';
import { BottomSheet } from './components/BottomSheet';
import { AdminDashboard } from './components/AdminDashboard';
import { ProfileView } from './components/ProfileView';
import { AuthView } from './components/AuthView';
import { DriverDashboard } from './components/DriverDashboard';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Map as MapIcon, 
  Shield, 
  CreditCard, 
  User as UserIcon, 
  Settings,
  RefreshCw, 
  Star, 
  Info, 
  AlertTriangle, 
  X,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  LogOut
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const { user, profile, loading, login, logout, isAuthenticating, isAdmin, role } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [locations, setLocations] = useState<Record<string, LiveLocation>>({});
  const [activeTab, setActiveTab] = useState<'map' | 'premium' | 'wallet' | 'profile' | 'admin'>('map');
  const [isInteriorOpen, setIsInteriorOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [isBusDetailsOpen, setIsBusDetailsOpen] = useState(false);
  const [activeBusId, setActiveBusId] = useState<string | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);

  // Fetch Booked Seats for Active Vehicle
  useEffect(() => {
    if (!user || !selectedVehicle) {
      setBookedSeats([]);
      return;
    }
    const q = query(
      collection(db, 'bookings'), 
      where('vehicleId', '==', selectedVehicle.id),
      where('status', '==', 'active')
    );
    return onSnapshot(q, (snap) => {
      setBookedSeats(snap.docs.map(d => d.data().seatId));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'bookings');
    });
  }, [user, selectedVehicle]);

  // Fetch Vehicles
  useEffect(() => {
    if (!user) return;
    return onSnapshot(collection(db, 'vehicles'), (snap) => {
      setVehicles(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'vehicles');
    });
  }, [user]);

  // Fetch Live Locations
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'live_locations'));
    return onSnapshot(q, (snap) => {
      const newLocs: Record<string, LiveLocation> = {};
      snap.docs.forEach(d => {
        const data = d.data();
        newLocs[data.vehicleId] = { ...data, updatedAt: data.updatedAt?.toDate() } as LiveLocation;
      });
      setLocations(prev => ({ ...prev, ...newLocs }));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'live_locations');
    });
  }, [user]);

  // Seed and Start Simulation
  useEffect(() => {
    if (!user) return;
    let intervalId: any;
    async function init() {
      const { seedInitialData } = await import('./services/seedData');
      const { startSimulation } = await import('./services/busSimulator');
      await seedInitialData();
      intervalId = await startSimulation();
    }
    init();
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [user]);

  const handleBooking = async (seatId: string) => {
    if (!user || !profile || !selectedVehicle) return;

    if (profile.walletBalance < PREMIUM_RIDE_COST) {
      setAlert({ type: 'error', message: 'Insufficient Credits' });
      return;
    }

    try {
      const { runTransaction } = await import('firebase/firestore');
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const bookingRef = doc(collection(db, 'bookings'));
        
        const userSnap = await transaction.get(userRef);
        if (!userSnap.exists()) throw new Error("User profile missing");
        
        const currentBalance = userSnap.data().walletBalance;
        if (currentBalance < PREMIUM_RIDE_COST) throw new Error("Insufficient balance");

        transaction.update(userRef, {
          walletBalance: increment(-PREMIUM_RIDE_COST),
          ecoPoints: increment(ECO_REWARD_POINTS)
        });

        transaction.set(bookingRef, {
          userId: user.uid,
          vehicleId: selectedVehicle.id,
          seatId,
          fare: PREMIUM_RIDE_COST,
          status: 'active',
          createdAt: serverTimestamp(),
          userName: profile.name,
          qrCode: Math.random().toString(36).substring(7).toUpperCase()
        });
      });

      setAlert({ type: 'success', message: `Seat ${seatId} Secured // Node Auth Complete` });
      setIsInteriorOpen(false);
      setIsBusDetailsOpen(false);
    } catch (err: any) {
      setAlert({ type: 'error', message: err.message || 'Transaction Failed' });
      handleFirestoreError(err, OperationType.WRITE, 'bookings/users');
    }
  };

  const reportStatus = async (vehicleId: string, type: 'full' | 'arrived') => {
    if (!profile) return;
    try {
      await addDoc(collection(db, 'reports'), { vehicleId, type, userId: profile.id, timestamp: serverTimestamp() });
      await updateDoc(doc(db, 'users', profile.id), { ecoPoints: increment(ECO_REWARD_POINTS) });
      setAlert({ type: 'success', message: 'Status reported! +10 EcoPoints.' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reports');
    }
  };

  if (loading) return (
    <div className="h-screen w-full bg-white flex items-center justify-center">
      <RefreshCw className="animate-spin text-brand-info" size={32} />
    </div>
  );

  if (!user) return <AuthView />;

  if (role === 'driver') return <DriverDashboard />;

  const activeBus = vehicles.find(v => v.id === activeBusId);

  return (
    <div className="w-full h-screen bg-bg-main text-brand-primary font-sans overflow-hidden relative flex flex-col">
      
        {/* Header - Academic Sync */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-border-subtle flex items-center justify-between px-6 z-20 sticky top-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-brand-primary flex items-center justify-center font-black text-white rounded-lg shadow-lg">B</div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">KNUST // {profile?.name.split(' ')[0].toUpperCase()}</p>
              <h1 className="text-base font-extrabold tracking-tighter uppercase leading-none">BUSTLE <span className="text-brand-accent">OS</span></h1>
            </div>
          </div>
          
          <div className="hidden md:flex items-center space-x-6">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">Next Class</p>
              <p className="text-xs font-bold font-mono text-brand-info">Physics 102 @ 14:00</p>
            </div>
            <div className="h-8 w-px bg-slate-200"></div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[10px] leading-none text-slate-400 uppercase font-bold mb-1 underline">Balance</p>
                <p className="text-sm font-mono font-black text-brand-primary">₵{profile?.walletBalance.toFixed(2)}</p>
              </div>
              <div className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden hover:border-brand-accent transition-colors shadow-sm">
                <img src={profile?.avatarUrl} alt="User" className="w-full h-full object-cover" />
              </div>
              <button 
                onClick={logout}
                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center border border-slate-200"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <button 
              onClick={logout}
              className="w-9 h-9 rounded-xl bg-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center border border-slate-200"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 relative overflow-hidden bg-slate-50">
          <AnimatePresence mode="wait">
            {activeTab === 'map' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
                  <MapContainer
                    center={[KNUST_CENTER.lat, KNUST_CENTER.lng]}
                    zoom={15}
                    zoomControl={false}
                    className="w-full h-full"
                  >
                    <TileLayer
                      url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    {vehicles.map(v => {
                      const loc = locations[v.id];
                      if (!loc) return null;
                      return (
                        <VehicleMarker 
                          key={v.id} 
                          vehicle={v} 
                          location={loc} 
                          onClick={() => {
                            setActiveBusId(v.id);
                            setIsBusDetailsOpen(true);
                          }}
                        />
                      );
                    })}
                    
                    {/* Gravity Zones (High Demand Nodes) */}
                    {[{ name: 'UNIT-REP', lat: 6.6732, lng: -1.5670 }, { name: 'BIZ-HUB', lat: 6.6760, lng: -1.5690 }].map(node => (
                      <Marker 
                        key={node.name} 
                        position={[node.lat, node.lng]}
                        icon={L.divIcon({
                          className: 'gravity-node',
                          html: `<div class="relative">
                                    <div class="absolute w-20 h-20 bg-brand-info/5 rounded-full border border-brand-info/10 -translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
                                    <div class="z-10 bg-white/90 backdrop-blur-sm border border-slate-200 px-2 py-1 rounded-sm text-[8px] font-black text-slate-500 uppercase -translate-x-1/2">${node.name}</div>
                                 </div>`,
                          iconSize: [0, 0]
                        })}
                      />
                    ))}
                  </MapContainer>

                {/* Floating Map Controls / Bento Info */}
                <div className="absolute top-6 left-6 right-6 pointer-events-none flex flex-col gap-3">
                  <motion.div 
                    initial={{ x: -20, opacity: 0 }} 
                    animate={{ x: 0, opacity: 1 }}
                    className="bg-white/90 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-xl max-w-xs pointer-events-auto"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-brand-info/10 rounded-lg flex items-center justify-center text-brand-info">
                        <TrendingUp size={16} />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Network Health</p>
                        <p className="text-xs font-bold">12 Active Shuttles // Optimal</p>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* Other tabs follow same Bento Cards style */}
            {activeTab === 'premium' && (
              <motion.div key="premium" className="absolute inset-0 bg-bg-main p-6 pt-12 overflow-y-auto">
                 <div className="max-w-md mx-auto">
                    <header className="mb-10">
                      <h2 className="text-3xl font-black tracking-tight text-brand-primary uppercase">BUSTLE <span className="text-brand-accent">PREMIUM</span></h2>
                      <p className="text-slate-500 font-mono text-[10px] uppercase tracking-widest">Bustle Premium Tier // Air Conditioned</p>
                    </header>
                    
                    <div className="grid gap-6">
                      {vehicles.filter(v => v.type === 'premium').map(v => (
                        <div key={v.id} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all border-b-4 border-b-brand-accent group">
                           <div className="flex justify-between items-start mb-6">
                              <div>
                                 <h3 className="text-2xl font-black tracking-tighter uppercase mb-1">{v.name}</h3>
                                 <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">In Transit // 5 mins away</span>
                                 </div>
                              </div>
                              <div className="bg-slate-50 p-3 rounded-2xl text-right">
                                 <p className="text-[9px] font-black text-slate-400 uppercase">Fare</p>
                                 <p className="text-xl font-mono font-black text-brand-primary">₵{PREMIUM_RIDE_COST.toFixed(2)}</p>
                              </div>
                           </div>
                           
                           <button 
                             onClick={() => { setSelectedVehicle(v); setIsInteriorOpen(true); }}
                             className="w-full h-12 bg-brand-primary text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-brand-primary/20 group-hover:bg-brand-accent transition-colors"
                           >
                              Reserve Private Cabin
                           </button>
                        </div>
                      ))}
                    </div>
                 </div>
              </motion.div>
            )}

            {activeTab === 'wallet' && (
              <motion.div key="wallet" className="absolute inset-0 bg-bg-main p-6 pt-12 overflow-y-auto">
                 <div className="max-w-md mx-auto space-y-8">
                    <div className="bg-brand-primary p-10 rounded-[40px] text-white shadow-2xl relative overflow-hidden group">
                       <div className="relative z-10">
                          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Bustle Digital Wallet</p>
                          <h2 className="text-5xl font-black tracking-tighter mb-10">₵{profile?.walletBalance.toFixed(2)}</h2>
                          <div className="flex gap-4">
                             <button className="flex-1 h-12 bg-white text-brand-primary rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-black/20 hover:scale-105 transition-transform">Top Up (MoMo)</button>
                             <button className="flex-1 h-12 bg-white/10 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest border border-white/20 hover:bg-white/20 transition-colors">Vouchers</button>
                          </div>
                       </div>
                       <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-brand-accent/10 rounded-full blur-[100px] group-hover:scale-110 transition-transform duration-1000" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-white border border-slate-200 p-6 rounded-3xl">
                          <p className="text-[9px] font-black text-slate-400 uppercase mb-2">Eco Points</p>
                          <p className="text-2xl font-mono font-black">{profile?.ecoPoints}</p>
                          <div className="mt-3 flex items-center gap-1 text-emerald-500">
                             <TrendingUp size={12} />
                             <span className="text-[10px] font-bold">+120 this week</span>
                          </div>
                       </div>
                       <div className="bg-white border border-slate-200 p-6 rounded-3xl">
                          <p className="text-[9px] font-black text-slate-400 uppercase mb-2">Trips Taken</p>
                          <p className="text-2xl font-mono font-black">42</p>
                          <div className="mt-3 flex items-center gap-1 text-brand-info">
                             <Star size={12} />
                             <span className="text-[10px] font-bold">4.9 Runner</span>
                          </div>
                       </div>
                    </div>
                 </div>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div key="profile" className="absolute inset-0 bg-slate-50 overflow-y-auto">
                <ProfileView />
              </motion.div>
            )}

            {activeTab === 'admin' && isAdmin && (
              <motion.div key="admin" className="absolute inset-0 bg-slate-50 overflow-y-auto">
                <AdminDashboard />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Global Professionals Bottom Nav */}
        <nav className="h-20 bg-white border-t border-border-subtle flex items-center justify-around px-8 z-30 pb-2">
           {[
             { id: 'map', icon: MapIcon, label: 'Explore' },
             { id: 'premium', icon: Shield, label: 'Premium' },
             { id: 'wallet', icon: CreditCard, label: 'Wallet' },
             { id: 'profile', icon: UserIcon, label: 'Profile' },
             ...(isAdmin ? [{ id: 'admin', icon: Settings, label: 'Admin' }] : [])
           ].map((tab) => {
             const Icon = tab.icon;
             const active = activeTab === tab.id;
             return (
               <button 
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id as any)}
                 className={cn(
                   "flex flex-col items-center gap-1 group transition-all h-16 justify-center",
                   active ? "text-brand-primary" : "text-slate-400"
                 )}
               >
                 <div className={cn(
                   "w-11 h-11 rounded-2xl flex items-center justify-center transition-all",
                   active ? "bg-brand-primary text-white shadow-xl shadow-brand-primary/20 scale-105" : "group-hover:bg-slate-100"
                 )}>
                   <Icon size={20} className={active ? "scale-105" : ""} />
                 </div>
                 <span className={cn(
                   "text-[9px] font-black uppercase tracking-widest",
                   active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                 )}>{tab.label}</span>
               </button>
             );
           })}
        </nav>

        {/* Alerts Overlay */}
        <AnimatePresence>
          {alert && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-28 left-6 right-6 z-[100]"
            >
              <div className={cn(
                "p-4 rounded-2xl shadow-2xl flex items-center gap-3 border backdrop-blur-md",
                alert.type === 'success' ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
              )}>
                {alert.type === 'success' ? <Star size={20} className="fill-emerald-500" /> : <AlertTriangle size={20} className="fill-red-500" />}
                <p className="text-sm font-bold flex-1">{alert.message}</p>
                <button onClick={() => setAlert(null)}><X size={18} /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Sheet for Shuttle Details */}
        <BottomSheet
          isOpen={isBusDetailsOpen}
          onClose={() => setIsBusDetailsOpen(false)}
          title={activeBus?.name || 'Bus Node'}
          subtitle={activeBus?.type === 'premium' ? 'BUSTLE PREMIUM FLEET' : 'PUBLIC CAMPUS SHUTTLE'}
        >
          <div className="space-y-8">
             <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-5 rounded-2xl">
                   <p className="text-[10px] font-black text-slate-400 uppercase mb-2 flex items-center gap-1"><Clock size={10} /> ETA Prediction</p>
                   <p className="text-xl font-black text-brand-info">3 MINS</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-2xl">
                   <p className="text-[10px] font-black text-slate-400 uppercase mb-2 flex items-center gap-1"><MapPin size={10} /> Current Stp</p>
                   <p className="text-xl font-black text-brand-primary uppercase">REPUBLIC</p>
                </div>
             </div>

             <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-4 border-l-4 border-brand-accent pl-3">Ghost Bus Prediction</h3>
                <div className="bg-brand-primary p-6 rounded-3xl text-white">
                   <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-black uppercase text-slate-400">Crowd-Source Load Status</span>
                      <span className="text-brand-accent font-black text-xs">85% FULL</span>
                   </div>
                   <div className="w-full h-1.5 bg-white/10 rounded-full mb-6 overflow-hidden">
                      <div className="h-full bg-brand-accent w-[85%]" />
                   </div>
                   <div className="flex gap-4">
                      <button onClick={() => reportStatus(activeBusId!, 'full')} className="flex-1 bg-white/10 hover:bg-white/20 h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-colors">Mark as Full</button>
                      <button onClick={() => reportStatus(activeBusId!, 'arrived')} className="flex-1 bg-white/10 hover:bg-white/20 h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-colors">Has Arrived</button>
                   </div>
                </div>
             </div>

             {activeBus?.type === 'premium' && (
                <button 
                  onClick={() => { setIsInteriorOpen(true); setIsBusDetailsOpen(false); setSelectedVehicle(activeBus); }}
                  className="w-full h-16 bg-brand-accent text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-brand-accent/20"
                >
                   Enter 3D Booking Cabin
                </button>
             )}
          </div>
        </BottomSheet>

        {/* 3D Interior Modal */}
        <BusInterior 
          isOpen={isInteriorOpen} 
          onClose={() => setIsInteriorOpen(false)}
          onBook={handleBooking}
          bookedSeats={bookedSeats}
        />

    </div>
  );
}

function VehicleMarker({ vehicle, location, onClick }: { vehicle: Vehicle, location: LiveLocation, onClick: () => void }) {
  const [iconElement, setIconElement] = useState<HTMLElement | null>(null);
  
  const icon = L.divIcon({
    className: 'custom-div-icon',
    html: '<div class="marker-container"></div>',
    iconSize: [80, 80],
    iconAnchor: [40, 40]
  });

  return (
    <Marker 
      position={[location.lat, location.lng]}
      icon={icon}
      eventHandlers={{
        click: onClick,
        add: (e) => {
          setIconElement(e.target.getElement().querySelector('.marker-container'));
        }
      }}
    >
      {iconElement && createPortal(
        <div className="relative flex flex-col items-center group">
          <div className={cn(
            "absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg border shadow-xl transition-all group-hover:-top-12 opacity-0 group-hover:opacity-100 z-50",
            vehicle.type === 'premium' ? "bg-brand-primary text-white border-brand-accent" : "bg-white text-brand-primary border-slate-200"
          )}>
            <p className="text-[9px] font-black uppercase tracking-widest whitespace-nowrap">{vehicle.name}</p>
          </div>
          <Vehicle3DMarker type={vehicle.type} bearing={location.bearing} name={vehicle.name} />
        </div>,
        iconElement
      )}
    </Marker>
  );
}

// Helper icons/components
