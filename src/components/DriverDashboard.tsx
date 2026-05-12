import React, { useState, useEffect, Suspense } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, onSnapshot, doc, updateDoc, setDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { useGeolocationBroadcast } from '../hooks/useGeolocationBroadcast';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Power, 
  Bus, 
  Users, 
  QrCode, 
  LayoutDashboard, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  X, 
  Camera,
  MapPin,
  Maximize2
} from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows, Float, Text, Html } from '@react-three/drei';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Vehicle, Booking } from '../types';

// --- 3D Seat Component ---
function Seat({ id, status, studentName, onConfirm }: { 
  id: string, 
  status: 'available' | 'booked' | 'confirmed', 
  studentName?: string,
  onConfirm?: () => void 
}) {
  const [hovered, setHovered] = useState(false);
  
  const color = status === 'confirmed' ? '#22c55e' : status === 'booked' ? '#fbbf24' : '#e2e8f0';
  const emissive = status === 'booked' && !hovered ? '#fbbf24' : '#000';
  const emissiveIntensity = status === 'booked' ? 0.5 : 0;

  return (
    <group position={[0, 0, 0]}>
      <mesh 
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          if (status === 'booked' && onConfirm) onConfirm();
        }}
      >
        <boxGeometry args={[0.5, 0.4, 0.5]} />
        <meshStandardMaterial 
          color={color} 
          roughness={0.2} 
          metalness={0.1}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {status === 'booked' && (
          <Html position={[0, 0.6, 0]} center>
            <div className="bg-white/90 backdrop-blur-sm border border-brand-accent p-2 rounded-lg shadow-xl pointer-events-none whitespace-nowrap">
              <p className="text-[8px] font-black uppercase text-brand-primary">SECURE BOOKED</p>
              <p className="text-[10px] font-black text-slate-800">{studentName || 'Reserved'}</p>
            </div>
          </Html>
        )}
      </mesh>
      {/* Seat Back */}
      <mesh position={[0, 0.4, -0.2]}>
        <boxGeometry args={[0.5, 0.8, 0.1]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

// --- 3D Bus Base ---
function BusBase() {
  return (
    <mesh position={[1, -0.5, -2]} receiveShadow>
      <boxGeometry args={[5, 0.2, 8]} />
      <meshStandardMaterial color="#0f172a" roughness={0.5} />
    </mesh>
  );
}

// --- Main Driver Dashboard ---
export function DriverDashboard() {
  const { profile, logout } = useAuth();
  const [isOnDuty, setIsOnDuty] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [activePassenger, setActivePassenger] = useState<Booking | null>(null);

  // Stats
  const [passengersToday, setPassengersToday] = useState(42);
  const [dutyStartTime, setDutyStartTime] = useState<Date | null>(null);

  // Location Hook
  const { lastUpdate } = useGeolocationBroadcast(selectedVehicleId, isOnDuty);

  useEffect(() => {
    // Fetch vehicles
    const unsubVehicles = onSnapshot(collection(db, 'vehicles'), (snap) => {
      setVehicles(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle)));
    });

    return () => unsubVehicles();
  }, []);

  useEffect(() => {
    if (!selectedVehicleId) return;

    // Fetch bookings for this vehicle
    const q = query(collection(db, 'bookings'), where('vehicleId', '==', selectedVehicleId));
    const unsubBookings = onSnapshot(q, (snap) => {
      setBookings(snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking)));
    });

    return () => unsubBookings();
  }, [selectedVehicleId]);

  const toggleDuty = async () => {
    if (!profile) return;
    const newState = !isOnDuty;
    setIsOnDuty(newState);
    
    if (newState) {
      setDutyStartTime(new Date());
    } else {
      setDutyStartTime(null);
    }

    try {
      await updateDoc(doc(db, 'users', profile.id), {
        'driverStatus': newState ? 'on_duty' : 'off_duty'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.id}`);
    }
  };

  const handleConfirmBoarding = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'boarded',
        boardedAt: serverTimestamp()
      });
      setActivePassenger(null);
      setPassengersToday(prev => prev + 1);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
    }
  };

  // QR Scanner Logic
  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    if (showQRScanner) {
      scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 250 }, false);
      scanner.render((decodedText) => {
        // Find booking with this QR
        const booking = bookings.find(b => b.qrCode === decodedText);
        if (booking) {
          setActivePassenger(booking);
          if (scanner) {
            scanner.clear().catch(console.error);
          }
          setShowQRScanner(false);
        } else {
          alert("Invalid Token");
        }
      }, (err) => {
        // ignore errors
      });
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(console.error);
      }
    };
  }, [showQRScanner, bookings]);

  // Layout for 15-seater (3 columns, 5-6 rows)
  const seats = Array.from({ length: 15 }, (_, i) => ({
    id: `S${i + 1}`,
    x: (i % 3) * 1.5 - 1.5,
    z: Math.floor(i / 3) * -1.5 + 2,
  }));

  return (
    <div className="min-h-screen bg-[#0f172a] text-white p-6 lg:p-12 pb-32">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black tracking-tighter uppercase text-white flex items-center gap-3">
             <LayoutDashboard className="text-brand-accent" />
             Cockpit <span className="text-brand-accent">Alpha</span>
          </h1>
          <p className="text-slate-500 font-mono text-[10px] uppercase tracking-[0.3em] mt-1">Bus Node Control System // {profile?.name.toUpperCase()}</p>
        </div>
        <button onClick={logout} className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-red-500 transition-all">
          <Power size={18} />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column - Controls & Stats */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Duty Switch */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[32px] shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-1">Authorization</p>
                <h2 className="text-lg font-black tracking-tighter uppercase">Shift Status</h2>
              </div>
              <div className={`w-2.5 h-2.5 rounded-full ${isOnDuty ? 'bg-green-500 animate-pulse' : 'bg-slate-700'}`} />
            </div>

            <button 
              onClick={toggleDuty}
              className={`w-full py-4 rounded-2xl font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 text-xs ${
                isOnDuty 
                ? 'bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20' 
                : 'bg-brand-accent text-white shadow-xl shadow-brand-accent/20 hover:scale-[1.02]'
              }`}
            >
              <Power size={16} />
              {isOnDuty ? 'End Shift' : 'Go On Duty'}
            </button>

            <div className="mt-6 space-y-3">
              <label className="block text-[8px] font-black uppercase text-slate-500 tracking-widest">Active Vessel Assignment</label>
              <select 
                value={selectedVehicleId || ''} 
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-white font-black uppercase text-[10px] focus:outline-none focus:border-brand-accent"
              >
                <option value="">Select Vehicle...</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.type})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Performance Card */}
          <div className="bg-gradient-to-br from-brand-primary to-slate-900 border border-white/10 p-8 rounded-[40px] shadow-2xl">
            <div className="flex items-center gap-3 mb-8">
              <TrendingUp className="text-brand-accent" size={20} />
              <h3 className="text-sm font-black uppercase tracking-widest">Performance Matrix</h3>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Pax Count</p>
                <p className="text-3xl font-black tracking-tighter">{passengersToday}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Duty Time</p>
                <p className="text-2xl font-black tracking-tighter uppercase">
                  {dutyStartTime ? Math.floor((new Date().getTime() - dutyStartTime.getTime()) / 1000 / 60) : 0} <span className="text-xs text-brand-accent">Min</span>
                </p>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-white/5">
              <div className="flex items-center gap-3 text-xs font-bold text-green-400">
                <CheckCircle size={14} />
                System Health: Optimally Online
              </div>
              {lastUpdate && (
                <div className="flex items-center gap-3 text-[9px] font-black text-slate-500 uppercase mt-4">
                  <MapPin size={12} className="text-brand-accent" />
                  Last Telemetry Sync: {lastUpdate.toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - 3D Manifest */}
        <div className="lg:col-span-8 relative">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[48px] h-[600px] overflow-hidden relative shadow-2xl group">
            {/* 3D Canvas */}
            <Canvas shadows>
              <PerspectiveCamera makeDefault position={[5, 6, 8]} fov={35} />
              <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2} minDistance={5} maxDistance={15} />
              <ambientLight intensity={0.5} />
              <pointLight position={[10, 10, 10]} intensity={1} castShadow />
              <spotLight position={[-10, 10, 10]} angle={0.15} penumbra={1} intensity={1} />
              
              <Environment preset="city" />
              
              <Suspense fallback={null}>
                <group position={[0, 0, 0]}>
                  {seats.map((seat) => {
                    const booking = bookings.find(b => b.seatId === seat.id);
                    return (
                      <group key={seat.id} position={[seat.x, 0, seat.z]}>
                        <Seat 
                          id={seat.id} 
                          status={booking ? (booking.status === 'boarded' ? 'confirmed' : 'booked') : 'available'}
                          studentName={booking?.userName} // In a real app we'd fetch this or it's in the doc
                          onConfirm={() => setActivePassenger(booking)}
                        />
                      </group>
                    );
                  })}
                  <BusBase />
                </group>
                <ContactShadows resolution={1024} scale={20} blur={2} opacity={0.25} far={10} color="#000" position={[0, -0.5, 0]} />
              </Suspense>
            </Canvas>

            {/* Overlays */}
            <div className="absolute top-8 left-8 p-4 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10">
              <div className="flex items-center gap-3">
                <Users size={16} className="text-brand-accent" />
                <h4 className="text-[10px] font-black uppercase tracking-widest">Live manifest: {bookings.length}/15 Occupied</h4>
              </div>
            </div>

            <button 
              onClick={() => setShowQRScanner(true)}
              className="absolute bottom-8 right-8 w-14 h-14 bg-brand-accent text-white rounded-full flex items-center justify-center shadow-2xl shadow-brand-accent/40 hover:scale-110 active:scale-95 transition-all z-10"
            >
              <QrCode size={24} />
            </button>

            {/* Selection HUD */}
            <AnimatePresence>
              {activePassenger && (
                <motion.div 
                  initial={{ x: 300, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 300, opacity: 0 }}
                  className="absolute top-8 right-8 w-64 bg-white p-6 rounded-3xl shadow-2xl z-20 border border-slate-200"
                >
                  <button onClick={() => setActivePassenger(null)} className="absolute top-4 right-4 text-slate-400 hover:text-brand-primary">
                    <X size={16} />
                  </button>
                  <p className="text-[9px] font-black uppercase text-slate-400 mb-4 tracking-widest">Passenger Terminal</p>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-brand-primary font-black uppercase">
                       {activePassenger.seatId}
                    </div>
                    <div>
                      <h5 className="text-sm font-black text-brand-primary">{activePassenger.userName || 'Student User'}</h5>
                      <p className="text-[10px] text-slate-500 font-bold uppercase">{activePassenger.id.substring(0,8)}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleConfirmBoarding(activePassenger.id)}
                    className="w-full py-4 bg-green-500 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-green-500/20 hover:bg-green-600 transition-colors"
                  >
                    Confirm Boarding
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* QR Scanner Modal */}
      <AnimatePresence>
        {showQRScanner && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-white rounded-[40px] overflow-hidden shadow-2xl relative"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                 <div>
                    <h2 className="text-xl font-black uppercase tracking-tighter text-brand-primary">Optical Validator</h2>
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Scan encrypted transit token</p>
                 </div>
                 <button onClick={() => setShowQRScanner(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                    <X size={20} className="text-slate-400" />
                 </button>
              </div>
              <div className="p-8">
                 <div id="reader" className="w-full aspect-square bg-slate-100 rounded-3xl overflow-hidden shadow-inner flex items-center justify-center border-4 border-dashed border-slate-200">
                    <Camera size={48} className="text-slate-300" />
                 </div>
                 <div className="mt-8 flex items-center gap-4 text-xs text-slate-500 font-bold">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
                    Waiting for hardware initialization...
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
