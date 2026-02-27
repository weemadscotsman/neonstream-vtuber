import React, { useState } from 'react';
import { BackgroundAsset, BackgroundType, BlendMode } from '../types';
import { generateBackgroundImage, generateBackgroundVideo, generateAvatarImage, generateCreativePrompt, generateContextAwareAvatar } from '../services/geminiService';
import { Wand2, Image as ImageIcon, Video, User, Layers, Loader2, PlayCircle, Fingerprint, Ghost, UserCircle, Sparkles } from 'lucide-react';

interface ControlPanelProps {
  assets: BackgroundAsset[];
  onAssetSelect: (asset: BackgroundAsset) => void;
  onSegmentationToggle: (enabled: boolean) => void;
  isSegmentationEnabled: boolean;
  onAvatarGenerated: (url: string | null) => void;
  blendMode: BlendMode;
  setBlendMode: (mode: BlendMode) => void;
  isDirectorMode: boolean;
  setIsDirectorMode: (enabled: boolean) => void;
  currentBackground: BackgroundAsset | null;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
  assets, 
  onAssetSelect, 
  onSegmentationToggle, 
  isSegmentationEnabled,
  onAvatarGenerated,
  blendMode,
  setBlendMode,
  isDirectorMode,
  setIsDirectorMode,
  currentBackground
}) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genType, setGenType] = useState<'IMAGE' | 'VIDEO' | 'AVATAR'>('IMAGE');
  const [activeTab, setActiveTab] = useState<'GENERATE' | 'ASSETS'>('GENERATE');

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      if (genType === 'IMAGE') {
        const asset = await generateBackgroundImage(prompt);
        onAssetSelect(asset);
      } else if (genType === 'VIDEO') {
        const asset = await generateBackgroundVideo(prompt);
        onAssetSelect(asset);
      } else {
        const avatarUrl = await generateAvatarImage(prompt);
        onAvatarGenerated(avatarUrl);
      }
    } catch (e) {
      console.error(e);
      alert("Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSmartAvatar = async () => {
     if (!currentBackground) {
        alert("Please select a background first.");
        return;
     }
     setIsGenerating(true);
     try {
        const avatarUrl = await generateContextAwareAvatar(currentBackground.prompt || "Sci-fi environment");
        onAvatarGenerated(avatarUrl);
        setGenType('AVATAR'); // Switch view
     } catch (e) {
        console.error(e);
     } finally {
        setIsGenerating(false);
     }
  };

  return (
    <div className="h-full flex flex-col bg-slate-900 border-l border-slate-800">
      
      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        <button 
          onClick={() => setActiveTab('GENERATE')}
          className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${activeTab === 'GENERATE' ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-950/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <Wand2 className="w-4 h-4" /> Neural Engine
        </button>
        <button 
          onClick={() => setActiveTab('ASSETS')}
          className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${activeTab === 'ASSETS' ? 'text-purple-400 border-b-2 border-purple-400 bg-purple-950/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <Layers className="w-4 h-4" /> Database
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
        
        {/* Director Mode Toggle (Top Level) */}
        <div className={`p-4 rounded-xl border transition-all ${isDirectorMode ? 'bg-cyan-900/20 border-cyan-500/50' : 'bg-slate-800 border-slate-700'}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isDirectorMode ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
              <span className="text-sm font-bold text-white">AI Director Mode</span>
            </div>
            <button 
                onClick={() => setIsDirectorMode(!isDirectorMode)}
                className={`w-10 h-5 rounded-full relative transition-colors ${isDirectorMode ? 'bg-cyan-500' : 'bg-slate-600'}`}
            >
              <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${isDirectorMode ? 'translate-x-5' : ''}`} />
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            Automatically generates and switches scenes based on mood analysis. Hands-free operation.
          </p>
        </div>

        {activeTab === 'GENERATE' && (
          <div className="space-y-6">
            
            {/* Blend Modes */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Compositing Mode</label>
              <div className="grid grid-cols-3 gap-2">
                 <button
                   onClick={() => setBlendMode('HUMAN')}
                   className={`p-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition-all ${blendMode === 'HUMAN' ? 'bg-slate-700 border-slate-500 text-white' : 'bg-transparent border-slate-700 text-slate-500'}`}
                 >
                   <UserCircle className="w-4 h-4" /> Human
                 </button>
                 <button
                   onClick={() => setBlendMode('AVATAR_OVERLAY')}
                   className={`p-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition-all ${blendMode === 'AVATAR_OVERLAY' ? 'bg-purple-900/40 border-purple-500 text-purple-300' : 'bg-transparent border-slate-700 text-slate-500'}`}
                 >
                   <Ghost className="w-4 h-4" /> Avatar
                 </button>
                 <button
                   onClick={() => setBlendMode('HOLO_SKIN')}
                   className={`p-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition-all ${blendMode === 'HOLO_SKIN' ? 'bg-cyan-900/40 border-cyan-500 text-cyan-300' : 'bg-transparent border-slate-700 text-slate-500'}`}
                 >
                   <Fingerprint className="w-4 h-4" /> Holo-Skin
                 </button>
              </div>
            </div>

            <hr className="border-slate-800" />

            {/* Type Selector */}
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setGenType('IMAGE')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${genType === 'IMAGE' ? 'bg-cyan-500/10 border-cyan-500 text-cyan-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
              >
                <ImageIcon className="w-5 h-5" />
                <span className="text-[10px] font-bold uppercase">Image</span>
              </button>
              <button 
                onClick={() => setGenType('VIDEO')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${genType === 'VIDEO' ? 'bg-pink-500/10 border-pink-500 text-pink-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
              >
                <Video className="w-5 h-5" />
                <span className="text-[10px] font-bold uppercase">Veo Video</span>
              </button>
              <button 
                onClick={() => setGenType('AVATAR')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${genType === 'AVATAR' ? 'bg-purple-500/10 border-purple-500 text-purple-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
              >
                <User className="w-5 h-5" />
                <span className="text-[10px] font-bold uppercase">Avatar</span>
              </button>
            </div>

            {/* Prompt Input */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                 <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                   {genType === 'AVATAR' ? 'Character Specs:' : 'Environment Specs:'}
                 </label>
                 {genType === 'AVATAR' && currentBackground && (
                   <button 
                    onClick={handleSmartAvatar}
                    disabled={isGenerating}
                    className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1"
                   >
                     <Sparkles className="w-3 h-3" /> Auto-Match BG
                   </button>
                 )}
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={genType === 'AVATAR' ? "Anime girl, cybernetic enhancements..." : "Cyberpunk alleyway, neon lights, rain..."}
                className="w-full h-24 bg-black/30 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none font-mono"
              />
            </div>

            {/* Action Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt}
              className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all uppercase tracking-wide text-xs ${isGenerating ? 'bg-slate-800 cursor-not-allowed text-slate-500 border border-slate-700' : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-900/50'}`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  Execute Generation
                </>
              )}
            </button>

            {/* Global Toggles */}
            <div className="pt-6 border-t border-slate-800 space-y-4">
               <div className="flex items-center justify-between">
                 <span className="text-xs font-medium text-slate-400">Segmentation Mask</span>
                 <button 
                   onClick={() => onSegmentationToggle(!isSegmentationEnabled)}
                   className={`w-8 h-4 rounded-full transition-colors relative ${isSegmentationEnabled ? 'bg-green-500' : 'bg-slate-700'}`}
                 >
                   <div className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${isSegmentationEnabled ? 'translate-x-4' : ''}`} />
                 </button>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'ASSETS' && (
          <div className="space-y-4">
             {assets.map(asset => (
               <div key={asset.id} className="group relative rounded-lg overflow-hidden border border-slate-800 hover:border-cyan-500 transition-all bg-black/20">
                 <div className="aspect-video w-full">
                     {asset.type === BackgroundType.VIDEO ? (
                       <video src={asset.url} className="w-full h-full object-cover" muted />
                     ) : (
                       <img src={asset.url} className="w-full h-full object-cover" />
                     )}
                 </div>
                 
                 <div className="p-3">
                   <p className="text-[10px] text-slate-400 truncate font-mono">{asset.prompt}</p>
                   <div className="flex gap-2 mt-2">
                       <button
                         onClick={() => onAssetSelect(asset)}
                         className="flex-1 py-1.5 bg-slate-800 hover:bg-cyan-900 text-cyan-400 text-xs rounded uppercase font-bold tracking-wide transition-colors"
                       >
                         Load
                       </button>
                       <button className="p-1.5 bg-slate-800 hover:bg-red-900/50 text-slate-500 hover:text-red-400 rounded transition-colors">
                           <div className="w-3 h-3 border-2 border-current rounded-full" />
                       </button>
                   </div>
                 </div>

                 {asset.type === BackgroundType.VIDEO && (
                   <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[9px] font-bold text-white flex items-center gap-1 backdrop-blur-sm border border-white/10">
                     <Video className="w-2 h-2" /> VEO
                   </div>
                 )}
               </div>
             ))}
             
             {assets.length === 0 && (
                <div className="text-center py-12 text-slate-600">
                    <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-xs">Database Empty</p>
                </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
};