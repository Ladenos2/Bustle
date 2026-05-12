import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float } from '@react-three/drei';
import { VehicleType } from '../types';
import * as THREE from 'three';

function BusModel({ type, bearing }: { type: VehicleType, bearing: number }) {
  const meshRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        -(bearing * Math.PI) / 180, // Negative because map bearing is clockwise
        0.1
      );
    }
  });

  const isPremium = type === 'premium';
  const bodyColor = isPremium ? '#b45309' : '#2563eb';
  const accentColor = isPremium ? '#0f172a' : '#1e293b';
  const metalness = isPremium ? 0.7 : 0.2;
  const roughness = isPremium ? 0.2 : 0.5;

  return (
    <group ref={meshRef}>
      <Float speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
        {/* Chassis / Lower Body */}
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.2, 0.5, 2.7]} />
          <meshStandardMaterial color={bodyColor} roughness={roughness} metalness={metalness} />
        </mesh>
        
        {/* Upper Cabin / Glass */}
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[1.15, 0.5, 2.2]} />
          <meshStandardMaterial color="#0f172a" transparent opacity={0.9} metalness={0.9} roughness={0.05} />
        </mesh>

        {/* Roof Panel */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[1.1, 0.05, 2.0]} />
          <meshStandardMaterial color={isPremium ? '#1e293b' : bodyColor} />
        </mesh>

        {/* Front Grill/Bumper Area */}
        <mesh position={[0, 0.3, -1.35]} castShadow>
          <boxGeometry args={[1.2, 0.4, 0.1]} />
          <meshStandardMaterial color={accentColor} metalness={0.8} />
        </mesh>

        {/* Rear Plate/Bumper Area */}
        <mesh position={[0, 0.3, 1.35]} castShadow>
          <boxGeometry args={[1.2, 0.4, 0.1]} />
          <meshStandardMaterial color={accentColor} metalness={0.8} />
        </mesh>

        {/* Headlights (Front is -Z) */}
        <mesh position={[-0.45, 0.4, -1.36]}>
          <boxGeometry args={[0.2, 0.1, 0.05]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} />
        </mesh>
        <mesh position={[0.45, 0.4, -1.36]}>
          <boxGeometry args={[0.2, 0.1, 0.05]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} />
        </mesh>

        {/* Taillights (Rear is +Z) */}
        <mesh position={[-0.45, 0.4, 1.36]}>
          <boxGeometry args={[0.2, 0.1, 0.05]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1} />
        </mesh>
        <mesh position={[0.45, 0.4, 1.36]}>
          <boxGeometry args={[0.2, 0.1, 0.05]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1} />
        </mesh>

        {/* Side Passenger Door Indicator */}
        <mesh position={[0.61, 0.45, -0.6]}>
          <boxGeometry args={[0.02, 0.6, 0.5]} />
          <meshStandardMaterial color={accentColor} />
        </mesh>

        {/* Driver Door Indicator */}
        <mesh position={[-0.61, 0.45, -0.8]}>
          <boxGeometry args={[0.02, 0.6, 0.4]} />
          <meshStandardMaterial color={accentColor} />
        </mesh>

        {/* Decorative Side Trim - Premium only */}
        {isPremium && (
          <group>
             <mesh position={[0.61, 0.2, 0]}>
                <boxGeometry args={[0.02, 0.05, 2.4]} />
                <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0} />
             </mesh>
             <mesh position={[-0.61, 0.2, 0]}>
                <boxGeometry args={[0.02, 0.05, 2.4]} />
                <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0} />
             </mesh>
          </group>
        )}

        {/* Wheels */}
        {[[-0.6, 0.2, 0.8], [0.6, 0.2, 0.8], [-0.6, 0.2, -0.8], [0.6, 0.2, -0.8]].map((pos, i) => (
          <mesh key={i} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.2, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={1} />
          </mesh>
        ))}
      </Float>
    </group>
  );
}

export function Vehicle3DMarker({ type, bearing, name }: { type: VehicleType, bearing: number, name: string }) {
  return (
    <div className="relative w-20 h-20 flex flex-col items-center">
      <Canvas camera={{ position: [0, 4, 6], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={1.2} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <BusModel type={type} bearing={bearing} />
        <ContactShadows opacity={0.4} scale={10} blur={24} far={10} resolution={256} color="#000000" />
      </Canvas>
    </div>
  );
}
