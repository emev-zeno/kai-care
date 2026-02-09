
import React, { useState } from 'react';
import { AppState, VoiceIdentity } from './types';
import LiveSession from './components/LiveSession';

const ContactModal = ({ onClose }: { onClose: () => void }) => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="bg-[#020c1b] border border-blue-900/30 p-8 rounded-3xl max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-green-500">
            <i className="fa-solid fa-check text-2xl"></i>
          </div>
          <h3 className="text-2xl font-bold mb-2">Message Sent</h3>
          <p className="text-blue-300/60 mb-8">Thank you for your feedback. Our team will review your feature extension request.</p>
          <button 
            onClick={onClose}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#020c1b] border border-blue-900/30 p-8 rounded-3xl max-w-md w-full relative">
        <button onClick={onClose} className="absolute top-6 right-6 text-blue-300/40 hover:text-white transition-colors">
          <i className="fa-solid fa-xmark text-xl"></i>
        </button>
        <h3 className="text-2xl font-bold mb-2">Contact Us</h3>
        <p className="text-blue-300/60 mb-6 text-sm">Have a feature request or need custom support? Let us know.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">Full Name</label>
            <input required type="text" className="w-full bg-blue-900/10 border border-blue-900/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500" placeholder="John Doe" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">Email Address</label>
            <input required type="email" className="w-full bg-blue-900/10 border border-blue-900/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500" placeholder="john@example.com" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">Feature Extension Request</label>
            <textarea required rows={4} className="w-full bg-blue-900/10 border border-blue-900/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 resize-none" placeholder="What would you like us to build?"></textarea>
          </div>
          <button type="submit" className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-600/20">
            Submit Request
          </button>
        </form>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.LANDING);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const startSession = () => setState(AppState.CHAT_SESSION);
  const handleExit = () => setState(AppState.LANDING);

  return (
    <div className="min-h-screen bg-[#020c1b] text-white font-sans selection:bg-blue-500/30">
      {isContactOpen && <ContactModal onClose={() => setIsContactOpen(false)} />}
      
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 h-20 border-b border-blue-900/30 bg-[#020c1b]/80 backdrop-blur-xl flex items-center px-6 md:px-12 justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-700 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/40">
            <i className="fa-solid fa-headset text-xl text-white"></i>
          </div>
          <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-blue-200 tracking-tight">
            Kai Care
          </span>
        </div>
        <div className="flex gap-6 text-sm font-medium text-blue-300/70">
          <button onClick={() => setIsContactOpen(true)} className="hover:text-white transition-colors">Contact</button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-20">
        {state === AppState.LANDING && (
          <div className="flex flex-col items-center justify-center text-center px-6 py-24 min-h-[calc(100vh-80px)]">
            <h1 className="text-6xl md:text-8xl font-black mb-8 leading-[1.1] tracking-tighter text-blue-50">
              Instant Tech Support,<br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-300 to-blue-500">
                Visualized.
              </span>
            </h1>
            <p className="text-blue-200/60 text-lg md:text-xl max-w-2xl mb-12 font-light">
              Don't just talk about the problem. Show us. Kai uses real-time visual analysis 
              to guide you through any technical difficulty, step-by-step.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={startSession}
                className="px-12 py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-500 transition-all flex items-center gap-2 shadow-2xl shadow-blue-600/20 active:scale-95"
              >
                Talk to Kai
                <i className="fa-solid fa-microphone"></i>
              </button>
            </div>

            <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl">
              {[
                { icon: 'fa-microphone', title: 'Low Latency Voice', desc: 'Natural, fluid conversations with zero awkward silences.' },
                { icon: 'fa-eye', title: 'Visual Intelligence', desc: 'Kai sees exactly what you do to pinpoint issues instantly.' },
                { icon: 'fa-shield-halved', title: 'Private & Secure', desc: 'End-to-end encryption for all your support sessions.' }
              ].map((feature, i) => (
                <div key={i} className="p-8 bg-blue-900/10 border border-blue-900/30 rounded-3xl text-left backdrop-blur-sm">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 text-blue-400">
                    <i className={`fa-solid ${feature.icon} text-xl`}></i>
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-blue-50">{feature.title}</h3>
                  <p className="text-blue-300/50 text-sm leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {state === AppState.CHAT_SESSION && (
          <LiveSession 
            voice={VoiceIdentity.GIRL} 
            onExit={handleExit} 
          />
        )}
      </main>

      {/* Footer Branding */}
      <footer className="py-8 border-t border-blue-900/20 text-center text-blue-900 text-[10px] uppercase tracking-widest font-bold">
        © 2024 Kai Care Systems
      </footer>
    </div>
  );
};

export default App;
