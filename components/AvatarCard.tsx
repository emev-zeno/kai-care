
import React from 'react';
import { VoiceIdentity } from '../types';

interface AvatarCardProps {
  identity: VoiceIdentity;
  label: string;
  image: string;
  onSelect: (id: VoiceIdentity) => void;
}

const AvatarCard: React.FC<AvatarCardProps> = ({ identity, label, image, onSelect }) => {
  return (
    <button
      onClick={() => onSelect(identity)}
      className="group relative flex flex-col items-center p-6 bg-blue-900/10 border border-blue-900/30 rounded-2xl transition-all hover:scale-105 hover:bg-blue-900/20 hover:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
    >
      <div className="w-32 h-32 md:w-48 md:h-48 rounded-full overflow-hidden mb-6 border-4 border-blue-800/50 group-hover:border-blue-500 transition-colors">
        <img src={image} alt={label} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
      </div>
      <h3 className="text-xl font-semibold text-blue-50 mb-2">{label}</h3>
      <p className="text-blue-300/40 text-sm">Professional AI Agent</p>
      <div className="mt-4 px-4 py-2 bg-blue-600 rounded-lg text-white font-medium opacity-0 group-hover:opacity-100 transition-opacity">
        Select
      </div>
    </button>
  );
};

export default AvatarCard;
