
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { VoiceIdentity, TranscriptionEntry } from '../types';
import { encode, decode, decodeAudioData, floatTo16BitPCM } from '../utils/audio';

interface LiveSessionProps {
  voice: VoiceIdentity;
  onExit: () => void;
}

const SESSION_LIMIT_SECONDS = 600; // 10 minutes

const LiveSession: React.FC<LiveSessionProps> = ({ voice, onExit }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [transcriptions, setTranscriptions] = useState<TranscriptionEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(SESSION_LIMIT_SECONDS);

  const audioOutContextRef = useRef<AudioContext | null>(null);
  const audioInContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const currentOutputTranscriptionRef = useRef('');
  const currentInputTranscriptionRef = useRef('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcriptions]);

  // Timer logic
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [onExit]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const stopAllAudio = () => {
    activeSourcesRef.current.forEach(source => {
      try { source.stop(); } catch(e) {}
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  };

  const startSession = async () => {
    try {
      const tokenRes = await fetch('/api/token', { method: 'POST' });
      if (!tokenRes.ok) throw new Error('Could not start a session right now. Please try again shortly.');
      const { token } = await tokenRes.json();

      const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1alpha' } });

      audioOutContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioInContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });

      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `You are Kai, a professional customer support agent at Kai Care. 
          Your goal is to guide the user through their technical issues. 
          1. Greet them warmly. 
          2. Ask what their issue is.
          3. Once they explain, ask them to share their screen if they haven't yet so you can see what they see.
          4. When you see their screen, guide them step-by-step. Keep your responses concise and conversational for a smooth audio experience. 
          Note: This session is limited to 10 minutes total.`,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            const source = audioInContextRef.current!.createMediaStreamSource(micStream);
            const processor = audioInContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = floatTo16BitPCM(inputData);
              const base64Data = encode(pcmData);
              
              sessionPromiseRef.current?.then(session => {
                session.sendRealtimeInput({
                  media: {
                    data: base64Data,
                    mimeType: 'audio/pcm;rate=16000'
                  }
                });
              });
            };

            source.connect(processor);
            processor.connect(audioInContextRef.current!.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData && audioOutContextRef.current) {
              const ctx = audioOutContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.onended = () => activeSourcesRef.current.delete(source);
              
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              activeSourcesRef.current.add(source);
            }

            if (msg.serverContent?.interrupted) {
              stopAllAudio();
            }

            if (msg.serverContent?.outputTranscription) {
              currentOutputTranscriptionRef.current += msg.serverContent.outputTranscription.text;
            } else if (msg.serverContent?.inputTranscription) {
              currentInputTranscriptionRef.current += msg.serverContent.inputTranscription.text;
            }

            if (msg.serverContent?.turnComplete) {
              const userText = currentInputTranscriptionRef.current.trim();
              const agentText = currentOutputTranscriptionRef.current.trim();
              
              if (userText) setTranscriptions(prev => [...prev, { role: 'user', text: userText }]);
              if (agentText) setTranscriptions(prev => [...prev, { role: 'agent', text: agentText }]);
              
              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
            }
          },
          onerror: (e) => {
            console.error('Session error:', e);
            setError("Connection encountered an error. Please refresh.");
          },
          onclose: () => {
            setIsConnected(false);
          }
        }
      });

      sessionPromiseRef.current = sessionPromise;
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to start session. Check microphone permissions.");
    }
  };

  const startScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = stream;
      setIsScreenSharing(true);

      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      frameIntervalRef.current = window.setInterval(() => {
        if (ctx && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = 640;
          canvas.height = (video.videoHeight / video.videoWidth) * 640;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob((blob) => {
            if (blob) {
              const reader = new FileReader();
              reader.onloadend = () => {
                const base64Data = (reader.result as string).split(',')[1];
                sessionPromiseRef.current?.then(session => {
                  session.sendRealtimeInput({
                    media: { data: base64Data, mimeType: 'image/jpeg' }
                  });
                });
              };
              reader.readAsDataURL(blob);
            }
          }, 'image/jpeg', 0.6);
        }
      }, 2000);

      stream.getVideoTracks()[0].onended = () => stopScreenShare();

    } catch (err) {
      console.error("Screen share failed:", err);
    }
  };

  const stopScreenShare = () => {
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
    }
    screenStreamRef.current = null;
    setIsScreenSharing(false);
  };

  useEffect(() => {
    startSession();
    return () => {
      stopScreenShare();
      if (audioOutContextRef.current) audioOutContextRef.current.close();
      if (audioInContextRef.current) audioInContextRef.current.close();
    };
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-6xl mx-auto p-4 gap-6">
      {/* Header Info */}
      <div className="flex justify-between items-center bg-blue-900/10 p-4 rounded-2xl border border-blue-900/30 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-600/20 flex items-center justify-center border border-blue-500/30 shadow-inner">
             <i className="fa-solid fa-headset text-blue-400"></i>
          </div>
          <div>
            <h2 className="font-semibold text-blue-50">Session with Kai</h2>
            <div className="flex gap-3">
              <p className="text-xs text-blue-300/40">{isConnected ? 'Voice active' : 'Connecting...'}</p>
              <p className={`text-xs font-bold ${timeLeft < 60 ? 'text-red-400' : 'text-blue-400'}`}>
                {formatTime(timeLeft)}
              </p>
            </div>
          </div>
        </div>
        <button 
          onClick={onExit}
          className="px-4 py-2 bg-blue-900/30 hover:bg-blue-900/50 text-blue-200 text-sm rounded-lg transition-colors border border-blue-900/30"
        >
          End Session
        </button>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Main Interface */}
        <div className="flex-[2] flex flex-col gap-4 overflow-hidden">
          {/* Visual Area */}
          <div className="relative flex-1 bg-[#010810] rounded-3xl border border-blue-900/30 overflow-hidden group">
            {!isScreenSharing ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mb-6">
                  <i className="fa-solid fa-desktop text-3xl text-blue-400"></i>
                </div>
                <h3 className="text-xl font-medium text-blue-50 mb-2">Share your screen</h3>
                <p className="text-blue-300/40 text-sm max-w-sm mb-6">
                  Sharing your screen allows Kai to see what you're seeing and provide precise step-by-step guidance.
                </p>
                <button 
                  onClick={startScreenShare}
                  className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                >
                  <i className="fa-solid fa-arrow-up-from-bracket mr-2"></i>
                  Start Screen Share
                </button>
              </div>
            ) : (
              <>
                <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-black/60 rounded-full border border-blue-900/30 backdrop-blur-md flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                   <span className="text-[10px] uppercase font-bold tracking-widest text-blue-100">Live View</span>
                </div>
                <video 
                  autoPlay 
                  muted 
                  className="w-full h-full object-contain bg-zinc-950"
                  ref={(el) => { if(el && screenStreamRef.current) el.srcObject = screenStreamRef.current; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
                    <button 
                      onClick={stopScreenShare}
                      className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded-lg transition-colors shadow-lg"
                    >
                      Stop Sharing
                    </button>
                  </div>
                </div>
              </>
            )}
            
            {error && (
              <div className="absolute bottom-4 right-4 bg-red-900/90 border border-red-500 p-3 rounded-lg text-sm text-red-100 flex items-center gap-2">
                <i className="fa-solid fa-circle-exclamation"></i>
                {error}
              </div>
            )}
          </div>

          {/* Controls Bar */}
          <div className="bg-blue-900/10 border border-blue-900/30 p-4 rounded-2xl flex items-center justify-center gap-6 backdrop-blur-sm">
             <button className="w-12 h-12 rounded-full bg-blue-900/30 hover:bg-blue-900/50 text-blue-300 flex items-center justify-center transition-all border border-blue-900/30">
                <i className="fa-solid fa-microphone"></i>
             </button>
             <div className="flex-1 flex items-center justify-center px-4">
                <div className="flex gap-1">
                   {[...Array(12)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-1 bg-blue-400/40 rounded-full animate-bounce`} 
                        style={{ height: `${Math.random() * 24 + 4}px`, animationDelay: `${i * 0.1}s` }}
                      ></div>
                   ))}
                </div>
             </div>
             <button onClick={onExit} className="w-12 h-12 rounded-full bg-red-900/20 hover:bg-red-900/40 text-red-400 flex items-center justify-center transition-all border border-red-900/30">
                <i className="fa-solid fa-phone-slash"></i>
             </button>
          </div>
        </div>

        {/* Sidebar: Transcription */}
        <div className="flex-1 bg-blue-900/5 rounded-3xl border border-blue-900/30 flex flex-col overflow-hidden backdrop-blur-sm">
          <div className="p-4 border-b border-blue-900/30">
             <h3 className="font-semibold text-xs text-blue-400 uppercase tracking-widest">Conversation Log</h3>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
            {transcriptions.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-blue-600/5 flex items-center justify-center border border-blue-500/10 mb-2">
                   <i className="fa-solid fa-headset text-blue-900/40 text-2xl"></i>
                </div>
                <p className="text-blue-400/30 text-xs">Kai is listening for your issue. Go ahead, speak clearly.</p>
              </div>
            )}
            {transcriptions.map((t, i) => (
              <div key={i} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                  t.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-900/20' 
                    : 'bg-blue-900/20 text-blue-50 rounded-tl-none border border-blue-800/30'
                }`}>
                  {t.text}
                </div>
                <span className="text-[10px] text-blue-400/40 mt-1 uppercase font-bold tracking-tighter">
                  {t.role === 'user' ? 'You' : 'Kai'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveSession;
