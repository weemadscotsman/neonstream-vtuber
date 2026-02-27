import React, { useState, useEffect } from 'react';
import { Studio } from './components/Studio';
import { ControlPanel } from './components/ControlPanel';
import { ApiKeySelector } from './components/ApiKeySelector';
import { BackgroundAsset, BackgroundType, BlendMode } from './types';
import { Ghost, Zap, Activity } from 'lucide-react';
import { generateCreativePrompt, generateBackgroundVideo, generateBackgroundImage } from './services/geminiService';

export default function App() {
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [assets, setAssets] = useState<BackgroundAsset[]>([]);
  const [currentBackground, setCurrentBackground] = useState<BackgroundAsset | null>(null);
  const [isSegmentationEnabled, setIsSegmentationEnabled] = useState(true);
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [blendMode, setBlendMode] = useState<BlendMode>('HUMAN');
  const [isDirectorMode, setIsDirectorMode] = useState(false);

  const handleAssetSelect = (asset: BackgroundAsset) => {
    // Add to assets if not present
    if (!assets.find(a => a.id === asset.id)) {
      setAssets(prev => [asset, ...prev]);
    }
    setCurrentBackground(asset);
  };

  // Auto Director Logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (isDirectorMode && apiKeyReady) {
      // Run immediately then interval
      const runDirector = async () => {
        try {
           console.log("Director: Generating new scene...");
           // 1. Generate Prompt
           const prompt = await generateCreativePrompt("Sci-fi, Cyberpunk, or Abstract Digital Art");
           console.log("Director Prompt:", prompt);
           
           // 2. Decide Image vs Video (30% chance video)
           const isVideo = Math.random() > 0.7;
           
           let asset: BackgroundAsset;
           if (isVideo) {
             asset = await generateBackgroundVideo(prompt);
           } else {
             asset = await generateBackgroundImage(prompt);
           }
           
           handleAssetSelect(asset);
        } catch (e) {
           console.error("Director Error:", e);
        }
      };

      // Initial run delay
      const timeout = setTimeout(runDirector, 2000);

      // Interval (every 60 seconds)
      interval = setInterval(runDirector, 60000); 
      
      return () => {
          clearTimeout(timeout);
          clearInterval(interval);
      };
    }
    return () => {};
  }, [isDirectorMode, apiKeyReady]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans overflow-hidden selection:bg-cyan-500/30">
      <ApiKeySelector onKeySelected={() => setApiKeyReady(true)} />
      
      {/* Header */}
      <header className="h-14 border-b border-slate-800 bg-slate-950 flex items-center justify-between px-6 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-cyan-600 to-purple-600 rounded flex items-center justify-center shadow-[0_0_15px_rgba(34,211,238,0.3)]">
            <Ghost className="w-5 h-5 text-white" />
          </div>
          <div>
             <h1 className="text-base font-bold text-white tracking-widest uppercase">
               Neon<span className="text-cyan-400">Stream</span>
             </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           {isDirectorMode && (
             <div className="text-[10px] font-mono text-cyan-400 animate-pulse flex items-center gap-2">
               AUTO_DIRECTOR_ENGAGED <Activity className="w-3 h-3" />
             </div>
           )}
           <div className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-500">
             V 2.0.0 BETA
           </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(2,6,23,0.95),rgba(2,6,23,0.95)),url('https://picsum.photos/1920/1080?blur=10')] bg-cover opacity-50 pointer-events-none" />

        <div className="flex-1 p-6 flex flex-col items-center justify-center relative z-10">
          <div className="w-full max-w-6xl mx-auto flex flex-col h-full justify-center">
            
            <div className="flex-1 flex items-center justify-center min-h-0">
                {apiKeyReady ? (
                <Studio 
                    currentBackground={currentBackground}
                    isSegmentationEnabled={isSegmentationEnabled}
                    avatarImage={avatarImage}
                    blendMode={blendMode}
                    isDirectorMode={isDirectorMode}
                />
                ) : (
                <div className="w-full aspect-video bg-slate-900/50 backdrop-blur rounded-2xl flex items-center justify-center border border-slate-800 border-dashed">
                    <p className="text-slate-500 animate-pulse font-mono">WAITING FOR SECURITY CLEARANCE (API KEY)...</p>
                </div>
                )}
            </div>
            
            {/* Quick Stats / Info under video */}
            <div className="mt-6 grid grid-cols-4 gap-4">
               <div className="p-3 rounded bg-slate-900/50 border border-slate-800 backdrop-blur">
                  <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-1 tracking-wider">Environment</h3>
                  <p className="text-xs text-cyan-300 truncate font-mono">{currentBackground ? (currentBackground.type === 'VIDEO' ? 'VIDEO_LOOP' : 'STATIC_IMAGE') : 'NULL'}</p>
               </div>
               <div className="p-3 rounded bg-slate-900/50 border border-slate-800 backdrop-blur">
                  <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-1 tracking-wider">Identity</h3>
                  <p className="text-xs text-purple-300 font-mono">{blendMode}</p>
               </div>
               <div className="p-3 rounded bg-slate-900/50 border border-slate-800 backdrop-blur">
                  <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-1 tracking-wider">AI Director</h3>
                  <p className={`text-xs font-mono ${isDirectorMode ? 'text-green-400' : 'text-slate-500'}`}>{isDirectorMode ? 'ONLINE' : 'STANDBY'}</p>
               </div>
                <div className="p-3 rounded bg-slate-900/50 border border-slate-800 backdrop-blur">
                  <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-1 tracking-wider">Processing</h3>
                  <p className="text-xs text-slate-300 flex items-center gap-2 font-mono"><Zap className="w-3 h-3 text-yellow-500" /> GPU_ACCEL</p>
               </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="w-80 h-full relative z-20 shadow-2xl border-l border-slate-800 bg-slate-900">
          <ControlPanel 
            assets={assets}
            onAssetSelect={handleAssetSelect}
            isSegmentationEnabled={isSegmentationEnabled}
            onSegmentationToggle={setIsSegmentationEnabled}
            onAvatarGenerated={setAvatarImage}
            blendMode={blendMode}
            setBlendMode={setBlendMode}
            isDirectorMode={isDirectorMode}
            setIsDirectorMode={setIsDirectorMode}
            currentBackground={currentBackground}
          />
        </aside>
      </main>
    </div>
  );
}