import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { Vehicle, UserProfile } from '../types';
import { Bus, User, Settings, AlertTriangle, ChevronRight, Plus, Trash2, CheckCircle, Clock, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Driver {
  id: string;
  name: string;
  licenseNumber: string;
  phone: string;
  status: 'on_duty' | 'off_duty';
  assignedVehicleId?: string;
}

interface MaintenanceLog {
  id: string;
  vehicleId: string;
  type: string;
  date: any;
  description: string;
  cost: number;
}

export function AdminDashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [activeTab, setActiveTab] = useState<'fleet' | 'drivers' | 'maintenance' | 'users'>('fleet');
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);

  useEffect(() => {
    const unsubVehicles = onSnapshot(collection(db, 'vehicles'), (snap) => {
      setVehicles(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle)));
    });
    const unsubDrivers = onSnapshot(collection(db, 'drivers'), (snap) => {
      setDrivers(snap.docs.map(d => ({ id: d.id, ...d.data() } as Driver)));
    });
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile)));
    });
    const unsubLogs = onSnapshot(query(collection(db, 'maintenance_logs'), orderBy('date', 'desc')), (snap) => {
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as MaintenanceLog)));
    });
    return () => {
      unsubVehicles();
      unsubDrivers();
      unsubUsers();
      unsubLogs();
    };
  }, []);

  const setUserRole = async (userId: string, role: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
    }
  };


  const handleAddVehicle = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newVehicle = {
      name: formData.get('name') as string,
      type: formData.get('type') as 'free' | 'premium',
      status: 'active',
      capacity: parseInt(formData.get('capacity') as string) || 40,
    };
    try {
      await addDoc(collection(db, 'vehicles'), newVehicle);
      setIsAddingVehicle(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'vehicles');
    }
  };

  const toggleVehicleStatus = async (id: string, current: string) => {
    try {
      await updateDoc(doc(db, 'vehicles', id), {
        status: current === 'active' ? 'inactive' : 'active'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `vehicles/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-12 pb-32">
      <header className="mb-12">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white">
            <Settings size={20} />
          </div>
          <h1 className="text-3xl font-black tracking-tighter uppercase text-brand-primary">Fleet Command</h1>
        </div>
        <p className="text-slate-500 font-medium">Real-time oversight and asset management system.</p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Active Fleet', value: vehicles.filter(v => v.status === 'active').length, icon: Bus, color: 'text-blue-600' },
          { label: 'On Duty Drivers', value: drivers.filter(d => d.status === 'on_duty').length, icon: User, color: 'text-green-600' },
          { label: 'Maintenance Due', value: vehicles.length > 0 ? 2 : 0, icon: AlertTriangle, color: 'text-amber-600' },
          { label: 'Daily Trips', value: '142', icon: ChevronRight, color: 'text-slate-600' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm"
          >
            <div className={`p-3 rounded-2xl bg-slate-50 w-fit mb-4 ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <p className="text-slate-500 text-xs font-black uppercase tracking-widest mb-1">{stat.label}</p>
            <h3 className="text-3xl font-black tracking-tighter text-brand-primary">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 bg-slate-200 p-1.5 rounded-2xl w-fit">
        {(['fleet', 'drivers', 'users', 'maintenance'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${
              activeTab === tab ? 'bg-white text-brand-primary shadow-sm scale-100' : 'text-slate-500 hover:text-slate-700 scale-95'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
        {activeTab === 'fleet' && (
          <div className="p-8">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl font-black tracking-tighter uppercase text-brand-primary">Global Fleet Registry</h2>
              <button 
                onClick={() => setIsAddingVehicle(true)}
                className="flex items-center gap-2 bg-brand-primary text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-brand-primary/20"
              >
                <Plus size={16} /> Register Vehicle
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Identity</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Classification</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Capacity</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {vehicles.map((v) => (
                    <tr key={v.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="py-6 px-4">
                        <div className="font-mono font-black text-brand-primary">{v.name}</div>
                        <div className="text-[10px] text-slate-400 uppercase font-black">{v.id}</div>
                      </td>
                      <td className="py-6 px-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          v.type === 'premium' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-blue-100 text-blue-700 border border-blue-200'
                        }`}>
                          {v.type}
                        </span>
                      </td>
                      <td className="py-6 px-4 font-black text-slate-600">{v.capacity} Pax</td>
                      <td className="py-6 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${v.status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                          <span className="text-[10px] font-black uppercase text-slate-500">{v.status}</span>
                        </div>
                      </td>
                      <td className="py-6 px-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => toggleVehicleStatus(v.id, v.status)}
                            className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-brand-primary transition-all border border-transparent hover:border-slate-200"
                          >
                            <Clock size={16} />
                          </button>
                          <button 
                            className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-red-500 transition-all border border-transparent hover:border-slate-200"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="p-8">
            <h2 className="text-xl font-black tracking-tighter uppercase text-brand-primary mb-8">User Authority Management</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">User</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Email</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Current Authorization</th>
                    <th className="pb-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {users.map((u) => (
                    <tr key={u.id} className="group hover:bg-slate-50">
                      <td className="py-6 px-4">
                        <div className="flex items-center gap-3">
                          <img src={u.avatarUrl} className="w-8 h-8 rounded-lg" />
                          <div className="font-bold text-brand-primary">{u.name}</div>
                        </div>
                      </td>
                      <td className="py-6 px-4 text-xs font-mono text-slate-500">{u.email}</td>
                      <td className="py-6 px-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                          u.role === 'admin' ? 'bg-red-50 text-red-700 border-red-100' : 
                          u.role === 'driver' ? 'bg-amber-50 text-amber-700 border-amber-100' : 
                          'bg-slate-50 text-slate-500 border-slate-100'
                        }`}>
                          {u.role || 'student'}
                        </span>
                      </td>
                      <td className="py-6 px-4">
                        <select 
                          value={u.role || 'student'}
                          onChange={(e) => setUserRole(u.id, e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-brand-primary"
                        >
                          <option value="student">Student</option>
                          <option value="driver">Driver</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Similar views for Drivers and Maintenance would go here */}
        {(activeTab === 'drivers' || activeTab === 'maintenance') && (
          <div className="p-20 text-center">
            <Settings size={64} className="mx-auto text-slate-200 mb-6 animate-spin-slow" />
            <h3 className="text-xl font-black tracking-tighter uppercase text-slate-400">Module Under Construction</h3>
            <p className="text-slate-400 text-sm mt-2">Connecting real-time biometric and telemetry streams.</p>
          </div>
        )}
      </div>

      {/* Add Vehicle Modal */}
      <AnimatePresence>
        {isAddingVehicle && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingVehicle(false)}
              className="absolute inset-0 bg-brand-primary/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl p-8"
            >
              <h2 className="text-2xl font-black tracking-tighter uppercase text-brand-primary mb-8">Node Registration</h2>
              <form onSubmit={handleAddVehicle} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Vehicle Name</label>
                  <input name="name" required placeholder="BUSTLE-P-02" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 placeholder:text-slate-300 focus:outline-none focus:border-brand-primary transition-colors font-mono font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Type</label>
                    <select name="type" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-primary transition-colors font-bold text-sm">
                      <option value="free">Standard Bustle</option>
                      <option value="premium">Bustle Premium</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Capacity</label>
                    <input name="capacity" type="number" defaultValue={40} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-primary transition-colors font-bold" />
                  </div>
                </div>
                <button type="submit" className="w-full h-16 bg-brand-primary text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
                  Initialize Vehicle
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
