export interface UserProfile {
  id: string;
  name: string;
  email: string;
  walletBalance: number;
  ecoPoints: number;
  studentId: string;
  avatarUrl?: string;
  isAdmin?: boolean;
  role?: 'student' | 'driver' | 'admin';
}

export type VehicleType = 'free' | 'premium';

export interface Vehicle {
  id: string;
  name: string;
  type: VehicleType;
  modelUrl: string;
  capacity: number;
  status: 'active' | 'inactive';
}

export interface LiveLocation {
  vehicleId: string;
  lat: number;
  lng: number;
  bearing: number;
  updatedAt: Date;
}

export interface Booking {
  id: string;
  userId: string;
  vehicleId: string;
  seatId: string;
  timestamp: Date;
  qrCode: string;
  amountPaid: number;
  status: 'active' | 'boarded' | 'cancelled';
  userName?: string;
  boardedAt?: Date;
}

export interface Report {
  id: string;
  vehicleId: string;
  type: 'full' | 'arrived';
  userId: string;
  timestamp: Date;
}
