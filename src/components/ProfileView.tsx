import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  CreditCard, 
  Leaf, 
  History, 
  QrCode, 
  LogOut, 
  ChevronRight, 
  Plus, 
  ExternalLink,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { UserProfile, Booking } from '../types';
import { useAuth } from '../hooks/useAuth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, orderBy, limit, onSnapshot, updateDoc, doc, increment } from 'firebase/firestore';

export function ProfileView() {
  const { profile, logout } = useAuth();
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [isTopUpLoading, setIsTopUpLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', profile.id),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    return onSnapshot(q, (snap) => {
      setRecentBookings(snap.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        timestamp: d.data().createdAt?.toDate() || new Date()
      } as Booking)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'bookings');
    });
  }, [profile]);

  const handleTopUp = async () => {
    if (!profile) return;
    setIsTopUpLoading(true);
    try {
      await updateDoc(doc(db, 'users', profile.id), {
        walletBalance: increment(50)
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.id}`);
    } finally {
      setIsTopUpLoading(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-12 pb-32">
      <header className="mb-10 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-black tracking-tighter uppercase text-brand-primary">Terminal Access</h1>
          <p className="text-slate-500 font-medium font-mono text-xs mt-1">SECURE NODE // {profile.id.substring(0, 8).toUpperCase()}</p>
        </div>
        <button 
          onClick={logout}
          className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-red-500 hover:border-red-100 transition-all shadow-sm active:scale-95"
        >
          <LogOut size={20} />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Digital ID */}
        <div className="lg:col-span-1 space-y-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative bg-brand-primary rounded-[32px] overflow-hidden shadow-2xl aspect-[3/4] max-w-sm mx-auto w-full group"
          >
            {/* ID Background Pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_0%_0%,#fbbf24_0%,transparent_50%)]" />
                <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_100%_100%,#fbbf24_0%,transparent_50%)]" />
            </div>

            <div className="relative h-full p-8 flex flex-col justify-between text-white">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-accent">Official Digital ID</p>
                  <h2 className="text-xl font-black tracking-tighter">BUSTLE FLEET</h2>
                </div>
                <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                  <QrCode size={24} className="text-brand-accent" />
                </div>
              </div>

              <div className="space-y-6">
                <div className="w-32 h-32 rounded-3xl overflow-hidden border-2 border-brand-accent/50 p-1 bg-white/5 backdrop-blur-sm">
                  <img 
                    src={profile.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}`} 
                    alt="Avatar"
                    className="w-full h-full object-cover rounded-2xl bg-slate-800"
                  />
                </div>
                
                <div>
                  <h3 className="text-2xl font-black tracking-tight">{profile.name}</h3>
                  <p className="text-brand-accent/80 font-mono text-sm uppercase tracking-widest mt-1">{profile.studentId}</p>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 flex justify-between items-end">
                <div>
                  <p className="text-[8px] font-black uppercase text-white/40 mb-1">Authorization Rank</p>
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-green-400" />
                    <span className="text-xs font-bold uppercase tracking-wider">{profile.isAdmin ? 'Command Admin' : 'Active Personnel'}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[8px] font-black uppercase text-white/40 mb-1">Status</p>
                  <p className="text-xs font-bold uppercase tracking-wider text-green-400">Verified</p>
                </div>
              </div>
            </div>
          </motion.div>
          
          {/* Eco Points Bento */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm overflow-hidden group hover:border-brand-accent/30 transition-all"
          >
             <div className="flex justify-between items-start mb-6">
                <div className="p-4 bg-green-50 rounded-2xl text-green-600">
                  <Leaf size={24} />
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Eco Reward Level</p>
                  <p className="text-sm font-bold text-green-600">Level 4 Citizen</p>
                </div>
             </div>
             <h4 className="text-4xl font-black text-brand-primary mb-2">{profile.ecoPoints} <span className="text-lg text-slate-400">EP</span></h4>
             <p className="text-xs text-slate-500 font-medium leading-relaxed">You've saved approximately <span className="text-green-600 font-bold">12kg of CO2</span> this month by using premium shuttles.</p>
             
             <div className="mt-6 pt-6 border-t border-slate-50">
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full w-3/4" />
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-[9px] font-black text-slate-400 uppercase">250 EP to Master rank</span>
                  <TrendingUp size={12} className="text-green-500" />
                </div>
             </div>
          </motion.div>
        </div>

        {/* Right Column: Wallet & History */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Wallet Bento */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm"
          >
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-3 text-brand-primary mb-3">
                  <CreditCard size={20} />
                  <span className="text-xs font-black uppercase tracking-[0.2em]">Wallet Controller</span>
                </div>
                <h3 className="text-5xl font-black tracking-tight text-brand-primary flex items-baseline gap-2">
                  <span className="text-xl text-slate-400 font-bold tracking-normal uppercase">GHS</span>
                  {profile.walletBalance.toFixed(2)}
                </h3>
              </div>
              <button 
                onClick={handleTopUp}
                disabled={isTopUpLoading}
                className="group flex items-center justify-center gap-3 bg-brand-primary text-white w-full py-5 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
              >
                {isTopUpLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Plus size={18} className="text-brand-accent group-hover:scale-125 transition-transform" />
                    Load Liquidity
                  </>
                )}
              </button>
            </div>
            
            <div className="bg-slate-50 rounded-3xl p-6 flex flex-col justify-between border border-slate-100">
               <div>
                 <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Active Perks</p>
                 <div className="space-y-3">
                    <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                      10% Cashback on Night Rides
                    </div>
                    <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                      Priority Boarding Enabled
                    </div>
                 </div>
               </div>
               <div className="pt-6">
                  <button className="flex items-center gap-2 text-[10px] font-black text-brand-primary uppercase tracking-widest hover:gap-3 transition-all">
                    View Benefits <ChevronRight size={12} className="text-brand-accent" />
                  </button>
               </div>
            </div>
          </motion.div>

          {/* Transaction History */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden"
          >
            <div className="p-8 border-b border-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <History size={20} className="text-brand-primary" />
                <h3 className="text-lg font-black uppercase tracking-tighter text-brand-primary text-slate-800">Flight Logs</h3>
              </div>
              <button className="text-[10px] font-black text-brand-accent hover:text-orange-600 uppercase tracking-widest transition-colors flex items-center gap-1">
                Export Data <ExternalLink size={10} />
              </button>
            </div>
            
            <div className="divide-y divide-slate-50 px-2">
              {recentBookings.length > 0 ? (
                recentBookings.map((booking) => (
                  <div key={booking.id} className="p-6 hover:bg-slate-50 transition-colors rounded-2xl flex items-center justify-between group">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-white transition-colors border border-transparent group-hover:border-slate-100">
                        <QrCode size={20} />
                      </div>
                      <div>
                        <p className="font-mono font-black text-brand-primary uppercase text-sm">Node {booking.vehicleId?.split('_')[0].toUpperCase()}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">
                          {booking.timestamp.toLocaleDateString()} • {booking.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-slate-800">-{booking.amountPaid?.toFixed(2) || '4.00'}</p>
                      <p className="text-[9px] font-black text-green-600 uppercase tracking-widest mt-1">Confirmed</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 text-center">
                  <History size={48} className="mx-auto text-slate-200 mb-4" />
                  <p className="text-slate-400 uppercase text-xs font-black tracking-widest">No Recent Logs Found</p>
                </div>
              )}
            </div>
            
            {recentBookings.length > 0 && (
              <div className="p-8 bg-slate-50/50 text-center border-t border-slate-50">
                 <button className="text-[10px] font-black text-slate-400 hover:text-brand-primary uppercase tracking-widest transition-colors">
                    Search Archive
                 </button>
              </div>
            )}
          </motion.div>
        </div>

      </div>
    </div>
  );
}
