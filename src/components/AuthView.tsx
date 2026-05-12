import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Mail, Lock, User, RefreshCw, Key, ChevronRight, Globe, School } from 'lucide-react';

export function AuthView() {
  const { login, register, isAuthenticating } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        const name = formData.get('name') as string;
        const studentId = formData.get('studentId') as string;
        await register(email, password, name, studentId);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await login();
    } catch (err: any) {
      setError(err.message || 'Google Login failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Abstract Background Decoration */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-brand-accent/5 rounded-full blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-blue-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <header className="text-center mb-10">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-16 h-16 bg-brand-accent flex items-center justify-center font-black text-white text-2xl mx-auto mb-6 rounded-2xl shadow-2xl shadow-brand-accent/20 rotate-3"
          >
            B
          </motion.div>
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-4xl font-black tracking-tight text-white uppercase"
          >
            BUSTLE <span className="text-brand-accent">TRANSIT</span>
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 font-mono text-[10px] uppercase tracking-[0.3em] mt-2"
          >
            Institutional Mobility System // v2.0
          </motion.p>
        </header>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-[40px] shadow-2xl"
        >
          <div className="flex bg-slate-800/50 p-1.5 rounded-2xl mb-8">
            <button 
              onClick={() => { setIsLogin(true); setError(null); }}
              className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${isLogin ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => { setIsLogin(false); setError(null); }}
              className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all ${!isLogin ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-5 overflow-hidden"
                >
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-accent transition-colors" size={18} />
                    <input name="name" required placeholder="Full Name" className="w-full bg-slate-800/50 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-accent transition-all font-bold" />
                  </div>
                  <div className="relative group">
                    <School className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-accent transition-colors" size={18} />
                    <input name="studentId" required placeholder="Student ID // XXXX" className="w-full bg-slate-800/50 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-accent transition-all font-mono font-bold" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-accent transition-colors" size={18} />
              <input name="email" type="email" required placeholder="Email Address" className="w-full bg-slate-800/50 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-accent transition-all font-bold" />
            </div>

            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-accent transition-colors" size={18} />
              <input name="password" type="password" required placeholder="Security Passcode" className="w-full bg-slate-800/50 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-accent transition-all font-bold" />
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs font-bold"
              >
                {error}
              </motion.div>
            )}

            <button 
              type="submit"
              disabled={isAuthenticating}
              className="w-full h-16 bg-brand-accent text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-brand-accent/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {isAuthenticating ? <RefreshCw className="animate-spin" size={20} /> : <Key size={18} />}
              {isAuthenticating ? 'Authorizing...' : isLogin ? 'Authenticate' : 'Incept Account'}
            </button>
          </form>

          <div className="mt-8 flex items-center gap-4">
             <div className="h-px bg-white/10 flex-1" />
             <span className="text-[10px] font-black uppercase text-slate-600 tracking-widest whitespace-nowrap">Trusted Nodes</span>
             <div className="h-px bg-white/10 flex-1" />
          </div>

          <button 
            onClick={handleGoogleLogin}
            className="w-full h-14 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all mt-6 flex items-center justify-center gap-3"
          >
             <Globe size={16} className="text-brand-accent" />
             Campus SSO Login
          </button>
        </motion.div>

        <footer className="mt-12 text-center text-slate-500">
           <p className="text-[9px] font-black uppercase tracking-[0.3em]">Hardware Encrypted // End-to-End Auth</p>
           <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                 <Shield size={12} className="text-brand-accent" />
                 <span className="text-[8px] font-bold uppercase">Biometric Verified</span>
              </div>
              <div className="flex items-center gap-2">
                 <RefreshCw size={12} className="text-slate-600" />
                 <span className="text-[8px] font-bold uppercase">Real-time Sync</span>
              </div>
           </div>
        </footer>
      </div>
    </div>
  );
}
