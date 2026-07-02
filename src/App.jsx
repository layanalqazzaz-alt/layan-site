import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithCustomToken
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  query
} from 'firebase/firestore';
import {
  Users, Rocket, Target, BarChart3, TrendingUp,
  CheckCircle2, MessageSquare, Shield, Zap, Send, PlusCircle, Sparkles
} from 'lucide-react';
import { auth, db, appId } from './firebase';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('radar');
  const [metrics, setMetrics] = useState({ leads: 100, appts: 15, pres: 10, sales: 3 });
  const [proofStory, setProofStory] = useState({ icp: '', outcome: '', steps: '' });
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. AUTHENTICATION (RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        const initialToken = import.meta.env.VITE_INITIAL_AUTH_TOKEN;
        if (initialToken) {
          await signInWithCustomToken(auth, initialToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth error:", err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. REAL-TIME DATA SYNC (RULE 1 & 2)
  useEffect(() => {
    if (!user) return;

    // Strategy document path
    const strategyDoc = doc(db, 'artifacts', appId, 'public', 'data', 'strategy', 'main');
    const unsubStrategy = onSnapshot(strategyDoc, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.metrics) setMetrics(data.metrics);
        if (data.proofStory) setProofStory(data.proofStory);
      }
    }, (err) => {
      console.error("Strategy sync error:", err);
    });

    // Tasks collection
    const tasksCol = collection(db, 'artifacts', appId, 'public', 'data', 'tasks');
    const unsubTasks = onSnapshot(tasksCol, (snapshot) => {
      const taskList = [];
      snapshot.forEach(doc => taskList.push({ id: doc.id, ...doc.data() }));
      setTasks(taskList);
    }, (err) => {
      console.error("Tasks sync error:", err);
    });

    return () => {
      unsubStrategy();
      unsubTasks();
    };
  }, [user]);

  // --- ACTIONS ---
  const updateMetric = async (key, val) => {
    if (!user) return;
    const newMetrics = { ...metrics, [key]: parseInt(val) || 0 };
    setMetrics(newMetrics);
    const strategyDoc = doc(db, 'artifacts', appId, 'public', 'data', 'strategy', 'main');
    try {
      await setDoc(strategyDoc, { metrics: newMetrics }, { merge: true });
    } catch (e) {
      console.error("Update error:", e);
    }
  };

  const updateProof = async (field, val) => {
    if (!user) return;
    const newProof = { ...proofStory, [field]: val };
    setProofStory(newProof);
    const strategyDoc = doc(db, 'artifacts', appId, 'public', 'data', 'strategy', 'main');
    try {
      await setDoc(strategyDoc, { proofStory: newProof }, { merge: true });
    } catch (e) {
      console.error("Update error:", e);
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    const text = e.target.taskInput.value;
    if (!text || !user) return;
    const taskId = crypto.randomUUID();
    const taskDoc = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', taskId);
    try {
      await setDoc(taskDoc, {
        text,
        completed: false,
        createdBy: user.uid,
        createdAt: Date.now()
      });
      e.target.reset();
    } catch (e) {
      console.error("Task add error:", e);
    }
  };

  const toggleTask = async (id, current) => {
    if (!user) return;
    const taskDoc = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', id);
    try {
      await updateDoc(taskDoc, { completed: !current });
    } catch (e) {
      console.error("Task update error:", e);
    }
  };

  // --- CALCULATIONS ---
  const acps = useMemo(() => metrics.sales > 0 ? (5000 * 0.15) : 750, [metrics.sales]);
  const acpl = useMemo(() => (acps * (metrics.sales / (metrics.leads || 1))), [metrics, acps]);

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-emerald-500"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <nav className="fixed left-0 top-0 h-full w-20 bg-slate-900 flex flex-col items-center py-8 gap-8 border-r border-slate-800 z-50">
        <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
          <Rocket size={24} />
        </div>
        <NavIcon active={activeTab === 'radar'} onClick={() => setActiveTab('radar')} icon={<Target size={24} />} label="LAPS" />
        <NavIcon active={activeTab === 'strategy'} onClick={() => setActiveTab('strategy')} icon={<Shield size={24} />} label="Proof" />
        <NavIcon active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} icon={<CheckCircle2 size={24} />} label="Tasks" />
        <NavIcon active={activeTab === 'scaling'} onClick={() => setActiveTab('scaling')} icon={<TrendingUp size={24} />} label="Scale" />
      </nav>

      {/* Main Content */}
      <main className="pl-20">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 uppercase tracking-tight">Claude Cowork</span>
            <span className="text-slate-400">/</span>
            <span className="text-slate-500 font-medium">Million Dollar Playbook</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/deck"
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors"
            >
              <Sparkles size={14} className="text-emerald-400" /> Deck Generator
            </Link>
            <div className="h-4 w-[1px] bg-slate-200 mx-2"></div>
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">ME</div>
              <div className="w-8 h-8 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">AI</div>
            </div>
            <div className="h-4 w-[1px] bg-slate-200 mx-2"></div>
            <div className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-1 rounded">UID: {user?.uid.slice(0, 8)}</div>
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          {activeTab === 'radar' && (
            <div className="space-y-8">
              <SectionHeader title="LAPS Dashboard" subtitle="Real-time conversion radar for your launch squad." />
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <MetricCard label="Leads" value={metrics.leads} icon={<MessageSquare className="text-blue-500" />} onUpdate={(v) => updateMetric('leads', v)} color="blue" />
                <MetricCard label="Appts" value={metrics.appts} icon={<Target className="text-indigo-500" />} onUpdate={(v) => updateMetric('appts', v)} color="indigo" />
                <MetricCard label="Pres." value={metrics.pres} icon={<BarChart3 className="text-purple-500" />} onUpdate={(v) => updateMetric('pres', v)} color="purple" />
                <MetricCard label="Sales" value={metrics.sales} icon={<Zap className="text-emerald-500" />} onUpdate={(v) => updateMetric('sales', v)} color="emerald" />
              </div>
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h3 className="font-bold mb-6 flex items-center gap-2"><BarChart3 size={18} className="text-emerald-500" /> Conversion Health</h3>
                <div className="flex items-end gap-1 h-48">
                  <Bar height={`${(metrics.leads/(metrics.leads || 1))*100}%`} label="L" color="bg-blue-400" />
                  <Bar height={`${(metrics.appts/(metrics.leads || 1))*100}%`} label="A" color="bg-indigo-400" />
                  <Bar height={`${(metrics.pres/(metrics.leads || 1))*100}%`} label="P" color="bg-purple-400" />
                  <Bar height={`${(metrics.sales/(metrics.leads || 1))*100}%`} label="S" color="bg-emerald-400" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'strategy' && (
            <div className="space-y-8">
              <SectionHeader title="Proof Story Builder" subtitle="Collaborate on the intellectual property foundations." />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <StrategyInput
                    label="Ideal Customer (ICP)"
                    value={proofStory.icp}
                    placeholder="e.g. Agency owners doing $10k-$50k/mo"
                    onChange={(v) => updateProof('icp', v)}
                  />
                  <StrategyInput
                    label="Named Outcome"
                    value={proofStory.outcome}
                    placeholder="e.g. The Key Person of Influence"
                    onChange={(v) => updateProof('outcome', v)}
                  />
                </div>
                <div className="bg-slate-900 rounded-3xl p-8 text-white">
                  <h3 className="text-emerald-400 font-bold text-xs uppercase tracking-widest mb-4">Live Preview</h3>
                  <div className="space-y-4">
                    <p className="text-2xl font-black">"I help <span className="text-emerald-400">{proofStory.icp || '...'}</span> achieve <span className="text-emerald-400">{proofStory.outcome || '...'}</span> through my 5-step methodology."</p>
                    <p className="text-slate-400 text-sm leading-relaxed">This proof story will underpin your Product for Prospects and your Core Offering.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-8">
              <SectionHeader title="Squad Sprint" subtitle="Notice / Know / Rate tasks for the current 24h cycle." />
              <form onSubmit={addTask} className="flex gap-4">
                <input
                  name="taskInput"
                  type="text"
                  placeholder="Drop a new mission for the squad..."
                  className="flex-grow bg-white border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
                <button type="submit" className="bg-emerald-500 text-white px-8 rounded-2xl font-bold flex items-center gap-2 hover:bg-emerald-600 transition-colors">
                  <PlusCircle size={20} /> Deploy
                </button>
              </form>
              <div className="grid grid-cols-1 gap-3">
                {tasks.sort((a,b) => b.createdAt - a.createdAt).map(task => (
                  <div key={task.id} className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${task.completed ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-4">
                      <button onClick={() => toggleTask(task.id, task.completed)} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300'}`}>
                        {task.completed && <CheckCircle2 size={14} />}
                      </button>
                      <span className={`font-medium ${task.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>{task.text}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-1 rounded uppercase tracking-widest">
                      Squad: {task.createdBy?.slice(0, 4)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'scaling' && (
            <div className="space-y-8">
              <SectionHeader title="Scaling Lab" subtitle="Calculate your allowable costs based on current squad performance." />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Squad Target: $1M Portfolio</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 font-medium">Allowable Cost Per Sale</span>
                        <span className="font-bold text-slate-900">${acps.toFixed(2)}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 w-full"></div>
                      </div>
                      <div className="flex justify-between text-sm pt-4">
                        <span className="text-slate-500 font-medium">Allowable Cost Per Lead</span>
                        <span className="font-bold text-slate-900">${acpl.toFixed(2)}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 w-[45%]"></div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 italic">"Scaling is just a math problem once the proof story is validated. If your lead cost is under ${acpl.toFixed(2)}, spend more money."</p>
                </div>
                <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white flex flex-col justify-center">
                  <h3 className="text-3xl font-black mb-4">Ready to Amplify?</h3>
                  <p className="text-slate-400 mb-8">Your LAPS dashboard suggests a {((metrics.sales/(metrics.leads || 1))*100).toFixed(1)}% conversion rate. You are ready for paid promotions.</p>
                  <div className="grid grid-cols-2 gap-4">
                    <button className="bg-slate-800 hover:bg-slate-700 p-4 rounded-2xl text-left transition-colors">
                      <div className="text-xs text-slate-500 mb-1 uppercase font-bold">Phase 1</div>
                      <div className="font-bold">Google Ads</div>
                    </button>
                    <button className="bg-slate-800 hover:bg-slate-700 p-4 rounded-2xl text-left transition-colors">
                      <div className="text-xs text-slate-500 mb-1 uppercase font-bold">Phase 2</div>
                      <div className="font-bold">Influencer JV</div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// --- SUB-COMPONENTS ---
function NavIcon({ active, icon, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`relative group p-3 rounded-xl transition-all ${active ? 'bg-emerald-500 text-white' : 'text-slate-500 hover:bg-slate-800'}`}
    >
      {icon}
      <span className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
        {label}
      </span>
      {active && <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-l-full"></div>}
    </button>
  );
}

function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-10">
      <h2 className="text-4xl font-black text-slate-900 mb-2">{title}</h2>
      <p className="text-slate-500 font-medium">{subtitle}</p>
    </div>
  );
}

function MetricCard({ label, value, icon, onUpdate, color }) {
  const colors = {
    blue: "border-blue-100 bg-blue-50/30",
    indigo: "border-indigo-100 bg-indigo-50/30",
    purple: "border-purple-100 bg-purple-50/30",
    emerald: "border-emerald-100 bg-emerald-50/30"
  };
  return (
    <div className={`p-6 rounded-[2rem] border-2 transition-all ${colors[color]}`}>
      <div className="flex justify-between items-center mb-4">
        <div className="p-2 bg-white rounded-xl shadow-sm">{icon}</div>
        <input
          type="number"
          value={value}
          onChange={(e) => onUpdate(e.target.value)}
          className="w-16 bg-white/50 border border-slate-200 rounded-lg text-center font-bold text-sm p-1 outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
      <div className="text-3xl font-black mb-1">{value}</div>
      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</div>
    </div>
  );
}

function StrategyInput({ label, value, placeholder, onChange }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white border border-slate-200 rounded-2xl p-4 min-h-[100px] outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-lg font-medium"
      />
    </div>
  );
}

function Bar({ height, label, color }) {
  return (
    <div className="flex-grow flex flex-col items-center gap-3">
      <div className="w-full bg-slate-100 rounded-t-xl relative overflow-hidden flex flex-col justify-end" style={{ height: '100%' }}>
        <div className={`w-full rounded-t-lg transition-all duration-1000 ${color}`} style={{ height: height }}></div>
      </div>
      <span className="font-bold text-xs text-slate-400">{label}</span>
    </div>
  );
}
