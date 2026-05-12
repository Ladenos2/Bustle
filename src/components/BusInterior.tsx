import { useRef, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Text, Environment } from '@react-three/drei';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import * as THREE from 'three';
import { PREMIUM_RIDE_COST } from '../constants';

interface SeatProps {
  id: string;
  position: [number, number, number];
  status: 'available' | 'booked' | 'selected';
  onSelect: (id: string) => void;
}

function Seat({ id, position, status, onSelect }: SeatProps) {
  const [hovered, setHovered] = useState(false);
  
  const getColor = () => {
    if (status === 'booked') return '#b91c1c'; // Dark Red
    if (status === 'selected') return '#b45309'; // Gold
    return hovered ? '#1e293b' : '#cbd5e1';
  };

  return (
    <group 
      position={position}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        status !== 'booked' && onSelect(id);
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.6, 0.5]} />
        <meshStandardMaterial color={getColor()} roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[0, -0.3, 0]}>
        <boxGeometry args={[0.6, 0.15, 0.6]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <Text
        position={[0, 0.45, 0]}
        fontSize={0.2}
        color={status === 'available' ? '#0f172a' : 'white'}
        anchorX="center"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/jetbrainsmono/v18/t63v2p5pXvx04p04.woff"
      >
        {id}
      </Text>
    </group>
  );
}

interface BusInteriorProps {
  isOpen: boolean;
  onClose: () => void;
  onBook: (seatId: string) => void;
  bookedSeats: string[];
}

export function BusInterior({ isOpen, onClose, onBook, bookedSeats }: BusInteriorProps) {
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);

  // Reset selection when modal opens/closes
  useEffect(() => {
    if (!isOpen) setSelectedSeat(null);
  }, [isOpen]);

  const seats = Array.from({ length: 15 }, (_, i) => ({
    id: `A${i + 1}`,
    position: [
      (i % 3 - 1) * 1.0, 
      0, 
      Math.floor(i / 3) * -1.5 + 2
    ] as [number, number, number]
  }));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-white flex flex-col"
        >
          <div className="p-8 flex justify-between items-center bg-white border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-black text-brand-primary uppercase tracking-tight">BUSTLE PREMIUM CABIN</h2>
              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">3D CONFIGURATION // ACTIVE</p>
            </div>
            <button 
              onClick={onClose}
              className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors text-brand-primary"
            >
              <X size={24} />
            </button>
          </div>

          <div className="flex-1 relative bg-slate-50 cursor-move">
            <Canvas shadows dpr={[1, 2]}>
              <PerspectiveCamera makeDefault position={[6, 6, 12]} fov={40} />
              <OrbitControls minDistance={5} maxDistance={20} maxPolarAngle={Math.PI / 2.2} />
              
              <ambientLight intensity={0.8} />
              <spotLight position={[10, 10, 10]} intensity={1.5} angle={0.3} penumbra={1} castShadow />
              
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} receiveShadow>
                <planeGeometry args={[20, 30]} />
                <meshStandardMaterial color="#f1f5f9" />
              </mesh>

              <gridHelper args={[20, 20, '#e2e8f0', '#f1f5f9']} position={[0, -0.39, 0]} />

              {seats.map((seat) => (
                <Seat 
                  key={seat.id}
                  {...seat}
                  status={bookedSeats.includes(seat.id) ? 'booked' : selectedSeat === seat.id ? 'selected' : 'available'}
                  onSelect={setSelectedSeat}
                />
              ))}

              <Environment preset="city" />
            </Canvas>

            <div className="absolute top-8 left-8 pointer-events-none space-y-4">
              <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-slate-200 shadow-xl w-56">
                <h3 className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-4">Cabin Legend</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-red-700 rounded-md" />
                    <span className="text-[10px] text-slate-600 font-black uppercase">Occupied</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-brand-accent rounded-md" />
                    <span className="text-[10px] text-slate-600 font-black uppercase">Selected</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-slate-300 rounded-md" />
                    <span className="text-[10px] text-slate-600 font-black uppercase">Available</span>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-[9px] text-slate-400 leading-tight">Seats labeled A1–A15 for precise node identification.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {selectedSeat && (
              <motion.div 
                initial={{ y: 100 }}
                animate={{ y: 0 }}
                exit={{ y: 100 }}
                className="bg-brand-primary text-white p-8 lg:px-24 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-6"
              >
                <div className="flex items-center gap-8">
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Target Node</p>
                    <h4 className="text-4xl font-black font-mono tracking-tighter">{selectedSeat}</h4>
                  </div>
                  <div className="h-12 w-px bg-white/10 hidden md:block" />
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">System Verification</p>
                    <p className="text-sm font-bold uppercase tracking-widest text-brand-accent">Biometric Ready</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => onBook(selectedSeat)}
                  className="w-full md:w-80 h-16 bg-brand-accent text-white rounded-2xl font-black uppercase tracking-widest hover:bg-orange-600 transition-colors shadow-lg shadow-brand-accent/30 active:scale-95 flex items-center justify-center gap-3"
                >
                  Confirm {selectedSeat} • GHS {PREMIUM_RIDE_COST.toFixed(2)}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
