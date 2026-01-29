
import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { Server } from '../services/server';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onLogout: () => void;
  onHome: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, onHome }) => {
  const [aiOnline, setAiOnline] = useState(false);
  const stats = user.stats;
  const xpPercentage = (stats.xp / stats.xpToNextLevel) * 100;

  useEffect(() => {
    const check = async () => {
      const status = await Server.checkAILink();
      setAiOnline(status);
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#010410] text-slate-100">
      <nav className="border-b border-slate-800/50 bg-slate-950/40 backdrop-blur-2xl sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <button onClick={onHome} className="group flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                <i className="fas fa-home text-white"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-orbitron font-black tracking-tighter bg-gradient-to-r from-indigo-400 to-purple-500 bg-clip-text text-transparent leading-none">
                  QUEST AI
                </span>
                <span className="text-[8px] font-black text-slate-500 uppercase">Pi_Server_Node</span>
              </div>
            </button>

            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${aiOnline ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
               <span className={`w-1.5 h-1.5 rounded-full ${aiOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
               <span className={`text-[8px] font-black uppercase ${aiOnline ? 'text-emerald-400' : 'text-red-400'}`}>
                 {aiOnline ? 'Local_Neural_Online' : 'Neural_Link_Severed'}
               </span>
            </div>
          </div>

          <div className="flex-1 max-w-sm mx-12 hidden lg:block">
            <div className="flex justify-between text-[9px] font-black uppercase text-slate-500 mb-1.5">
              <span>SYNC_LVL: {stats.level}</span>
              <span>Year {user.grade}</span>
              <span>{Math.round(xpPercentage)}%_DATA</span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
               <div className="h-full bg-indigo-500" style={{ width: `${xpPercentage}%` }}></div>
            </div>
          </div>

          <div className="flex items-center space-x-5">
            <button onClick={onLogout} className="text-[10px] font-black uppercase text-slate-500 hover:text-red-400 transition-colors">
              Disconnect
            </button>
            <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden">
               <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`} alt="Avatar" className="w-full h-full" />
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;
