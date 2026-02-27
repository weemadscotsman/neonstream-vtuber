import React, { useRef, useEffect, useState } from 'react';
import { Sparkles, AlertCircle, RefreshCw, Circle, StopCircle, Download } from 'lucide-react';
import { useMediaPipe } from '../hooks/useMediaPipe';
import { BackgroundAsset, BackgroundType, BlendMode } from '../types';

interface StudioProps {
  currentBackground: BackgroundAsset | null;
  isSegmentationEnabled: boolean;
  avatarImage: string | null;
  blendMode: BlendMode;
  isDirectorMode: boolean;
}

export const Studio: React.FC<StudioProps> = ({ 
  currentBackground, 
  isSegmentationEnabled, 
  avatarImage,
  blendMode,
  isDirectorMode
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgVideoRef = useRef<HTMLVideoElement>(null); 
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const { imageSegmenter, isLoaded, error: visionError } = useMediaPipe();
  
  const [streamActive, setStreamActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Recording State
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: false
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            setStreamActive(true);
          };
        }
      } catch (err: any) {
        console.error("Camera Error:", err);
        if (err.name === 'NotAllowedError') {
          setError("Camera access denied. Please allow permissions in your browser settings.");
        } else {
          setError("Could not access camera. Ensure no other app is using it.");
        }
      }
    };
    startCamera();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(t => t.stop());
      }
    };
  }, []);

  // Sync background video
  useEffect(() => {
    if (currentBackground?.type === BackgroundType.VIDEO && bgVideoRef.current) {
      bgVideoRef.current.src = currentBackground.url;
      bgVideoRef.current.play().catch(e => console.log("Autoplay blocked", e));
      bgVideoRef.current.loop = true;
    }
  }, [currentBackground]);

  // Preload Avatar Image
  useEffect(() => {
    if (avatarImage) {
      const img = new Image();
      img.src = avatarImage;
      img.onload = () => { avatarImgRef.current = img; };
    } else {
      avatarImgRef.current = null;
    }
  }, [avatarImage]);

  // Recording Logic
  const toggleRecording = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
    } else {
      if (!canvasRef.current) return;
      
      const stream = canvasRef.current.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        chunksRef.current = [];
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `neonstream-session-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setIsRecording(false);
      };
      
      recorder.start();
      setIsRecording(true);
    }
  };

  // Render Loop
  useEffect(() => {
    let animationId: number;
    let lastVideoTime = -1;

    const render = async () => {
      if (!videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      if (video.videoWidth && canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      // 1. Draw Background Layer
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height); // Clear
      
      if (currentBackground) {
        if (currentBackground.type === BackgroundType.IMAGE) {
          const img = new Image();
          img.src = currentBackground.url;
          if (img.complete) {
            const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
            const x = (canvas.width / 2) - (img.width / 2) * scale;
            const y = (canvas.height / 2) - (img.height / 2) * scale;
            ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
          }
        } else if (currentBackground.type === BackgroundType.VIDEO && bgVideoRef.current) {
           const vid = bgVideoRef.current;
           const scale = Math.max(canvas.width / vid.videoWidth, canvas.height / vid.videoHeight);
           const x = (canvas.width / 2) - (vid.videoWidth / 2) * scale;
           const y = (canvas.height / 2) - (vid.videoHeight / 2) * scale;
           ctx.drawImage(vid, x, y, vid.videoWidth * scale, vid.videoHeight * scale);
        }
      }

      // 2. Perform Segmentation
      let mask: Uint8Array | Float32Array | null = null;
      if (isSegmentationEnabled && isLoaded && imageSegmenter && streamActive) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const startTimeMs = performance.now();
          
          try {
            const result = imageSegmenter.segmentForVideo(video, startTimeMs);
            if (result.categoryMask) {
              // Copy data to CPU before closing
              mask = result.categoryMask.getAsUint8Array(); 
              // CRITICAL: Close mask to prevent memory leak
              result.categoryMask.close();
            }
          } catch (e) {
            console.warn("Segmentation dropped frame", e);
          }
        }
      }

      // 3. Draw Character Layer based on BlendMode
      if (mask) {
         // Create an offscreen canvas for the character composition
         const charCanvas = document.createElement('canvas');
         charCanvas.width = canvas.width;
         charCanvas.height = canvas.height;
         const charCtx = charCanvas.getContext('2d');
         
         if (charCtx) {
            const imageData = charCtx.getImageData(0, 0, canvas.width, canvas.height);
            const pixels = imageData.data;

            // Drawing video to temp context to read pixels
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = canvas.width;
            tempCanvas.height = canvas.height;
            const tempCtx = tempCanvas.getContext('2d');
            if (tempCtx) {
                tempCtx.drawImage(video, 0, 0);
                const videoData = tempCtx.getImageData(0, 0, canvas.width, canvas.height).data;

                // Process pixels based on mask
                const len = mask.length;
                for (let i = 0; i < len; i++) {
                   const isPerson = mask[i] > 0; // 0 is background
                   const pIndex = i * 4;

                   if (isPerson) {
                      if (blendMode === 'HUMAN') {
                         pixels[pIndex] = videoData[pIndex];
                         pixels[pIndex + 1] = videoData[pIndex + 1];
                         pixels[pIndex + 2] = videoData[pIndex + 2];
                         pixels[pIndex + 3] = 255;
                      } else if (blendMode === 'HOLO_SKIN' && avatarImgRef.current) {
                         // Pass through video for structure, but we will overlay texture later
                         pixels[pIndex] = videoData[pIndex];
                         pixels[pIndex + 1] = videoData[pIndex + 1];
                         pixels[pIndex + 2] = videoData[pIndex + 2];
                         pixels[pIndex + 3] = 200; // Base visibility
                      } else {
                         // AVATAR_OVERLAY: Hide user body to show background
                         pixels[pIndex + 3] = 0;
                      }
                   } else {
                      pixels[pIndex + 3] = 0; // Background transparent
                   }
                }
                charCtx.putImageData(imageData, 0, 0);
                
                // Draw the masked character result
                ctx.drawImage(charCanvas, 0, 0);

                // 4. Overlay logic for specific modes
                if (blendMode === 'HOLO_SKIN' && avatarImgRef.current) {
                    ctx.globalCompositeOperation = 'source-in';
                    const av = avatarImgRef.current;
                    const ar = av.width / av.height;
                    const h = canvas.height;
                    const w = h * ar;
                    const x = (canvas.width - w) / 2;
                    ctx.globalAlpha = 0.7; 
                    ctx.drawImage(av, x, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    ctx.globalCompositeOperation = 'source-over';
                }
            }
         }
      } else if (streamActive) {
         // Fallback no mask - just draw video
         ctx.drawImage(video, 0, 0);
      }

      // 5. Draw Avatar Overlay (Standard Mode)
      if (blendMode === 'AVATAR_OVERLAY' && avatarImgRef.current) {
          const avatar = avatarImgRef.current;
          const ar = avatar.width / avatar.height;
          // Draw avatar centered at bottom
          const h = canvas.height * 0.9;
          const w = h * ar;
          const x = (canvas.width - w) / 2;
          const y = (canvas.height - h); 
          ctx.drawImage(avatar, x, y, w, h);
      }
      
      // Flash effect for Director Mode
      if (isDirectorMode && Math.random() > 0.98) {
         ctx.fillStyle = `rgba(34, 211, 238, 0.1)`; 
         ctx.fillRect(0,0, canvas.width, canvas.height);
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [currentBackground, isSegmentationEnabled, isLoaded, imageSegmenter, streamActive, avatarImage, blendMode, isDirectorMode]);

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl shadow-cyan-900/20 border border-slate-800 group">
      {/* Hidden Source Elements */}
      <video ref={videoRef} className="hidden" playsInline muted autoPlay />
      <video ref={bgVideoRef} className="hidden" playsInline muted loop crossOrigin="anonymous" />
      
      {/* Main Canvas */}
      <canvas ref={canvasRef} className="w-full h-full object-contain" />
      
      {/* UI Overlays */}
      {!streamActive && !error && !visionError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
             <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_#06b6d4]" />
             <p className="text-cyan-400 font-mono text-sm tracking-widest">INITIALIZING NEURAL INTERFACE...</p>
          </div>
        </div>
      )}

      {(error || visionError) && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/95 backdrop-blur z-50">
          <div className="flex flex-col items-center gap-4 p-8 max-w-md text-center">
             <AlertCircle className="w-12 h-12 text-red-500 mb-2" />
             <h3 className="text-xl font-bold text-red-400">System Error</h3>
             <p className="text-slate-300 font-mono text-sm">{error || visionError}</p>
          </div>
        </div>
      )}
      
      {/* Status HUD */}
      <div className="absolute top-4 left-4 flex gap-2">
        <div className="px-2 py-1 bg-black/60 backdrop-blur rounded-md text-[10px] text-cyan-400 font-mono border border-cyan-500/30 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${streamActive ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-red-500'}`} />
            CAM_FEED
        </div>
        {isSegmentationEnabled && (
             <div className="px-2 py-1 bg-black/60 backdrop-blur rounded-md text-[10px] text-purple-400 font-mono border border-purple-500/30 flex items-center gap-2">
                <Sparkles className="w-3 h-3" />
                AI_MASK_V2
             </div>
        )}
        {isDirectorMode && (
             <div className="px-2 py-1 bg-cyan-900/80 backdrop-blur rounded-md text-[10px] text-cyan-200 font-mono border border-cyan-400/50 flex items-center gap-2 animate-pulse">
                <RefreshCw className="w-3 h-3 animate-spin-slow" />
                AUTO_DIRECTOR
             </div>
        )}
      </div>

      {/* Recording Controls */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={toggleRecording}
          className={`px-3 py-1.5 rounded-full font-mono text-xs font-bold flex items-center gap-2 transition-all ${isRecording ? 'bg-red-500 text-white shadow-[0_0_15px_#ef4444] animate-pulse' : 'bg-slate-800/80 text-slate-300 border border-slate-600 hover:bg-slate-700'}`}
        >
          {isRecording ? <StopCircle className="w-4 h-4" /> : <Circle className="w-4 h-4 fill-current text-red-500" />}
          {isRecording ? 'REC [ON]' : 'REC_MOV'}
        </button>
      </div>
      
      {/* Mode Indicator */}
      <div className="absolute bottom-4 right-4">
         <div className="text-right">
            <p className="text-[10px] text-slate-400 font-mono uppercase">Compositing Mode</p>
            <p className="text-xs font-bold text-white font-mono uppercase tracking-wider">{blendMode.replace('_', ' ')}</p>
         </div>
      </div>
    </div>
  );
};