
import React, { useState, useEffect } from 'react';
import { Server } from '../services/server';
import { User, AccessKey } from '../types';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'registry' | 'vault' | 'system'>('registry');
  const [users, setUsers] = useState<User[]>([]);
  const [keys, setKeys] = useState<AccessKey[]>([]);
  const [keyUses, setKeyUses] = useState(30);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [u, k] = await Promise.all([Server.getAllUsers(), Server.getAllKeys()]);
      setUsers(u);
      setKeys(k);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGenerateKey = async () => {
    await Server.generateKey(keyUses);
    await fetchData();
  };

  const handleResetProfile = async (id: string) => {
    if (confirm("Reset profile?")) { await Server.resetLearningProfile(id); await fetchData(); }
  };

  const handleBoostXP = async (id: string) => {
    await Server.boostXP(id, 500); await fetchData();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Purge user?")) { await Server.deleteUser(id); await fetchData(); }
  };

  if (loading) return <div className="p-20 text-center text-indigo-400 font-orbitron">Querying Pi Registry...</div>;

  return (
    <div className="space-y-8 pb-20">
      <div className="bg-slate-900 border border-slate-800 p-8 rounded-[3rem] shadow-2xl relative overflow-hidden">
        <h2 className="text-4xl font-orbitron font-black text-white">HIGH COMMAND</h2>
        <div className="flex space-x-2 mt-10">
          {['registry', 'vault', 'system'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab as 'registry' | 'vault' | 'system')}
              className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-slate-900/40 border border-slate-800 rounded-[3rem] p-8">
        {activeTab === 'registry' && (
          <div className="space-y-4">
            {users.map(u => (
              <div key={u.id} className="bg-slate-950 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-bold text-white uppercase tracking-tighter">{u.username}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Year {u.grade} • LVL {u.stats.level}</p>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => handleBoostXP(u.id)} className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg"><i className="fas fa-bolt"></i></button>
                  <button onClick={() => handleResetProfile(u.id)} className="p-2 bg-orange-500/10 text-orange-400 rounded-lg"><i className="fas fa-undo"></i></button>
                  <button onClick={() => handleDelete(u.id)} className="p-2 bg-red-500/10 text-red-500 rounded-lg"><i className="fas fa-trash"></i></button>
                </div>
              </div>
            ))}
          </div>
        )}
        {activeTab === 'vault' && (
          <div className="space-y-6">
            <div className="flex gap-4 items-end bg-slate-950 p-6 rounded-2xl">
              <input type="number" value={keyUses} onChange={e => setKeyUses(parseInt(e.target.value))} className="flex-1 bg-slate-900 p-4 rounded-xl text-white outline-none"/>
              <button onClick={handleGenerateKey} className="bg-indigo-600 px-8 py-4 rounded-xl font-black text-xs">FORGE KEY</button>
            </div>
            {keys.map(k => (
              <div key={k.id} className="bg-slate-950 p-6 rounded-2xl flex justify-between items-center border border-slate-800">
                <span className="font-orbitron text-indigo-400">{k.code}</span>
                <span className="text-[10px] text-slate-500">{k.currentUses}/{k.maxUses} Agents</span>
                <button onClick={async () => { await Server.deleteKey(k.id); await fetchData(); }} className="text-red-500"><i className="fas fa-times"></i></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
