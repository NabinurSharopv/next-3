
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Skull, Trash2, Plus, Sparkles, Flame, Heart, Zap, 
  Crosshair, Pencil, Check, Volume2, VolumeX
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface Task {
  id: string;
  text: string;
  isDead: boolean;
  createdAt: number;
}

// Eng ishonchli (CORS muammosiz) Google Actions audio manbalari
const AUDIO_SOURCES = [
  'https://actions.google.com/sounds/v1/foley/wind_howling.ogg',
  'https://actions.google.com/sounds/v1/ambiences/night_creatures.ogg',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-17.mp3'
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSummoning, setIsSummoning] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [bloodSplatters, setBloodSplatters] = useState<{ id: number; x: number; y: number }[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [audioStatus, setAudioStatus] = useState<'loading' | 'playing' | 'error' | 'idle'>('idle');
  const [isMounted, setIsMounted] = useState(false);

  const ambientAudio = useRef<HTMLAudioElement | null>(null);
  const slashAudio = useRef<HTMLAudioElement | null>(null);
  const summonAudio = useRef<HTMLAudioElement | null>(null);
  const addAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
    
    // Effektlar uchun kichik fayllar
    slashAudio.current = new Audio('https://actions.google.com/sounds/v1/foley/sword_clank.ogg');
    summonAudio.current = new Audio('https://actions.google.com/sounds/v1/human_voices/female_whisper_go_away.ogg');
    addAudio.current = new Audio('https://actions.google.com/sounds/v1/foley/knife_scrape_on_metal.ogg');

    return () => { 
      if (ambientAudio.current) {
        ambientAudio.current.pause();
        ambientAudio.current = null;
      }
    };
  }, []);

  const playWithFallback = (index: number) => {
    if (index >= AUDIO_SOURCES.length) {
      setAudioStatus('error');
      setHasStarted(true); 
      return;
    }

    setAudioStatus('loading');
    if (ambientAudio.current) {
      ambientAudio.current.pause();
    }

    const audio = new Audio(AUDIO_SOURCES[index]);
    audio.loop = true;
    audio.volume = 0.5;
    ambientAudio.current = audio;

    audio.play()
      .then(() => {
        setAudioStatus('playing');
        setHasStarted(true);
      })
      .catch((err) => {
        console.warn(`Source ${index} failed, trying next...`, err);
        playWithFallback(index + 1);
      });
  };

  const startRitual = (e: React.MouseEvent) => {
    e.preventDefault();
    playWithFallback(0);
  };

  const toggleMute = () => {
    if (!ambientAudio.current) return;
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (!newMuted) {
      ambientAudio.current.play().catch(() => {});
    } else {
      ambientAudio.current.pause();
    }
  };

  const createBloodEffect = (x: number, y: number) => {
    const id = Date.now();
    setBloodSplatters(prev => [...prev, { id, x, y }]);
    setTimeout(() => setBloodSplatters(prev => prev.filter(s => s.id !== id)), 1200);
    if (!isMuted && slashAudio.current) {
      slashAudio.current.currentTime = 0;
      slashAudio.current.play().catch(() => {});
    }
  };

  const handleAddTask = (text: string) => {
    if (text.trim()) {
      const newTask: Task = {
        id: Math.random().toString(36).substr(2, 7),
        text: text.trim(),
        isDead: false,
        createdAt: Date.now()
      };
      setTasks([newTask, ...tasks]);
      setInputValue('');
      if (!isMuted && addAudio.current) {
        addAudio.current.currentTime = 0;
        addAudio.current.play().catch(() => {});
      }
    }
  };

  const summonTask = async () => {
    setIsSummoning(true);
    if (!isMuted && summonAudio.current) {
      summonAudio.current.currentTime = 0;
      summonAudio.current.play().catch(() => {});
    }
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Suggest a very scary 2-word task for a butcher list. Only return text.",
      });
      handleAddTask(response.text || "Fresh meat");
    } catch (e) { 
      handleAddTask("Soul escaped"); 
    } finally { 
      setIsSummoning(false); 
    }
  };

  if (!isMounted) return <div className="min-h-screen bg-black" />;

  return (
    <div className="min-h-screen relative flex flex-col items-center p-4 overflow-hidden bg-black select-none font-serif">
      
      {/* RITUAL START OVERLAY */}
      {!hasStarted && (
        <div className="fixed inset-0 z-[2000] bg-black flex flex-col items-center justify-center">
          <div className="vignette opacity-100"></div>
          <Skull className="text-red-900 w-20 h-20 mb-6 animate-pulse" />
          <button 
            onClick={startRitual}
            className="group relative px-10 py-5 bg-red-950/20 border-2 border-red-700/50 rounded-full text-red-600 hover:bg-red-900 hover:text-white transition-all duration-700 shadow-[0_0_60px_rgba(153,0,0,0.4)] active:scale-95 cursor-pointer"
          >
            <span className="relative z-10 horror-font text-4xl tracking-[0.2em]">VOYAGE INTO DARKNESS</span>
          </button>
          
          <div className="mt-6 flex flex-col items-center gap-2">
            {audioStatus === 'loading' && (
              <p className="text-red-700 animate-pulse font-mono text-xs uppercase tracking-[0.3em]">Summoning spirits...</p>
            )}
            <p className="text-red-950/20 font-mono text-[9px] uppercase tracking-[0.8em]">Establishing neural link...</p>
          </div>
        </div>
      )}

      {/* Atmosphere Effects */}
      <div className="fixed inset-0 z-0 bg-horror-bg bg-cover bg-center opacity-40 animate-slow-zoom"></div>
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-black via-transparent to-black"></div>
      <div className="noise-overlay"></div>
      <div className="lightning-flash"></div>
      <div className="vignette z-10"></div>

      {/* Blood Rain */}
      {isMounted && [...Array(10)].map((_, i) => (
        <div key={i} className="blood-rain opacity-30" style={{ left: `${(i * 10)}%`, animationDelay: `${i * 0.8}s` }} />
      ))}

      {/* Equipment Graphics */}
      <div className="fixed inset-0 pointer-events-none z-20 overflow-hidden opacity-10 contrast-150">
        <div className="absolute top-4 left-4 w-32 h-32 animate-axe grayscale sepia brightness-50">
          <img src="https://images.unsplash.com/photo-1590422114389-724e393a652a?w=200" className="object-contain" alt="axe" />
        </div>
        <div className="absolute bottom-4 right-4 w-36 h-36 animate-chainsaw grayscale brightness-50">
          <img src="https://images.unsplash.com/photo-1615591386125-9686034f7f6a?w=200" className="object-contain" alt="chainsaw" />
        </div>
      </div>

      {/* Mute Toggle */}
      <button 
        onClick={toggleMute}
        className="fixed top-5 right-5 z-[110] p-2.5 bg-red-950/20 border border-red-900/20 rounded-full text-red-800 hover:text-red-500 transition-all active:scale-90"
      >
        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} className={audioStatus === 'playing' ? 'animate-pulse' : ''} />}
      </button>

      {/* Header (Balanced) */}
      <header className="z-30 text-center mb-6 mt-10 relative">
        <h1 className="blood-font text-5xl md:text-7xl text-red-800 drop-shadow-[0_0_25px_#ff0000]">
          BUTCHER
        </h1>
        <div className="horror-font text-base text-red-900/30 tracking-[0.6em] mt-2 flex items-center justify-center gap-3">
          <Flame className="w-4 h-4" />
          <span>LEDGER</span>
          <Flame className="w-4 h-4" />
        </div>
      </header>

      {/* Input Section (Balanced) */}
      <main className="w-full max-w-md z-30 flex flex-col gap-5">
        <div className="bg-black/95 border-b border-red-950 p-3 rounded-xl backdrop-blur-3xl shadow-2xl border-x border-red-900/5">
          <div className="flex gap-3">
            <div className="relative flex-1 group">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTask(inputValue)}
                placeholder="Inscribe offering..."
                className="w-full bg-transparent py-2 pl-12 pr-2 horror-font text-2xl text-red-700 outline-none placeholder:text-zinc-900"
              />
              <Crosshair className="absolute left-2.5 top-1/2 -translate-y-1/2 text-red-950 w-6 h-6 group-focus-within:text-red-500" />
            </div>
            <button onClick={() => handleAddTask(inputValue)} className="bg-red-950/40 hover:bg-red-800 text-red-500 px-4 rounded-lg transition-all active:scale-95">
              <Plus size={24} strokeWidth={4} />
            </button>
            <button onClick={summonTask} disabled={isSummoning} className="bg-zinc-950/70 text-red-950 px-4 rounded-lg border border-red-950/30 hover:text-red-600 transition-all">
              {isSummoning ? <Zap className="animate-spin w-5 h-5 text-red-500" /> : <Sparkles size={20} />}
            </button>
          </div>
        </div>

        {/* Task List (Balanced Items) */}
        <div className="space-y-3 max-h-[48vh] overflow-y-auto no-scrollbar pb-8 px-1">
          {tasks.length === 0 ? (
            <div className="text-center py-16 opacity-5 grayscale">
              <Skull size={80} className="mx-auto mb-3 text-red-950" />
              <p className="horror-font text-2xl uppercase tracking-widest">Hooks Empty</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div 
                key={task.id}
                className={`group relative flex items-center justify-between p-4 rounded-xl border-l-2 transition-all duration-500 ${
                  task.isDead ? 'border-red-950 bg-red-950/5 opacity-25 scale-[0.98]' : 'border-zinc-900 bg-zinc-950/50 hover:border-red-900/40'
                }`}
              >
                {editingTaskId === task.id ? (
                  <div className="flex items-center gap-3 flex-1">
                    <input 
                      autoFocus value={editValue} 
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (setTasks(tasks.map(t => t.id === task.id ? {...t, text: editValue} : t)), setEditingTaskId(null))}
                      className="flex-1 bg-black border-b border-red-800 p-1 horror-font text-xl text-red-600 outline-none"
                    />
                    <button onClick={() => {setTasks(tasks.map(t => t.id === task.id ? {...t, text: editValue} : t)); setEditingTaskId(null);}} className="text-green-950 hover:text-green-500"><Check size={24}/></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-4 cursor-pointer flex-1" onClick={(e) => {createBloodEffect(e.clientX, e.clientY); setTasks(tasks.map(t => t.id === task.id ? {...t, isDead: !t.isDead} : t))}}>
                      <div className={`w-9 h-9 flex items-center justify-center border rounded transition-all ${task.isDead ? 'bg-black border-red-900 rotate-180 scale-90' : 'bg-zinc-900 border-zinc-800'}`}>
                        {task.isDead ? <Skull size={16} className="text-red-900"/> : <Heart size={16} className="text-zinc-800 group-hover:text-red-950"/>}
                      </div>
                      <span className={`text-2xl horror-font tracking-[0.1em] transition-all truncate max-w-[220px] ${task.isDead ? 'slashed text-zinc-900' : 'text-zinc-500 group-hover:text-red-900'}`}>{task.text}</span>
                    </div>
                    <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition-all scale-90">
                      {!task.isDead && <button onClick={() => {setEditingTaskId(task.id); setEditValue(task.text);}} className="text-zinc-900 hover:text-red-800"><Pencil size={20}/></button>}
                      <button onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} className="text-zinc-900 hover:text-red-950"><Trash2 size={20}/></button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </main>

      {/* Footer (Balanced Stats) */}
      <footer className="mt-auto py-4 w-full max-w-md z-30 flex justify-around border-t border-red-950/10 bg-black/90 rounded-t-[40px] backdrop-blur-3xl">
        <div className="text-center group">
          <span className="horror-font text-5xl text-red-950 block group-hover:text-red-600 transition-all leading-none">{tasks.filter(t => !t.isDead).length}</span>
          <span className="text-[8px] font-mono tracking-[0.4em] text-red-900/30 uppercase mt-1 block">Breathing</span>
        </div>
        <div className="text-center group">
          <span className="horror-font text-5xl text-zinc-900 block group-hover:text-red-200 transition-all leading-none">{tasks.filter(t => t.isDead).length}</span>
          <span className="text-[8px] font-mono tracking-[0.4em] text-zinc-900/30 uppercase mt-1 block">Severed</span>
        </div>
      </footer>

      {/* Blood Spray Effects */}
      {bloodSplatters.map(s => (
        <div key={s.id} className="fixed z-[200] pointer-events-none" style={{ left: s.x - 15, top: s.y - 15 }}>
          <div className="w-10 h-10 bg-red-950/30 rounded-full blur-xl animate-ping" />
        </div>
      ))}
    </div>
  );
}
