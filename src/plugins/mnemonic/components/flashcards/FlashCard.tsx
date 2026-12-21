'use client';

import { useState } from 'react';

import GameOptionsMenu from '../common/GameOptionsMenu';

interface FlashCardProps {
  id?: string;
  front: string;
  back: string;
  isFlipped: boolean;
  onFlip: () => void;
  hint?: string | null;
  media?: { kind: 'image' | 'audio'; src: string }[] | null;
}

export default function FlashCard({ id = '', front, back, isFlipped, onFlip, hint, media }: FlashCardProps) {
  const [cardStyle, setCardStyle] = useState({ backgroundColor: 'white', color: '#1e293b' });

  const handleStyleChange = (newStyle: any) => {
    setCardStyle(prev => ({ ...prev, ...newStyle }));
  };

  return (
    <div
      className="relative w-full aspect-[4/3] cursor-pointer group perspective-1000"
    // Remove onClick from parent to handle menu clicks separate
    >
      <div
        className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''
          }`}
      >
        {/* Front */}
        <div
          className="absolute inset-0 w-full h-full backface-hidden rounded-[40px] shadow-xl border border-slate-100 p-12 flex flex-col items-center justify-center text-center transition-colors duration-300"
          style={cardStyle}
          onClick={onFlip}
        >
          {/* OPTION MENU (Stop propagation to prevent flip) */}
          <div className="absolute top-6 right-6" onClick={(e) => e.stopPropagation()}>
            <GameOptionsMenu
              questionId={id}
              onStyleChange={handleStyleChange}
              currentStyle={cardStyle}
            />
          </div>

          <span className="absolute top-8 text-xs font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-4 py-1.5 rounded-full">
            Question
          </span>
          <p className="text-2xl md:text-3xl font-black leading-snug">
            {front}
          </p>
          <p className="absolute bottom-8 text-slate-400 text-xs font-bold animate-pulse">
            Cliquer pour retourner
          </p>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 w-full h-full backface-hidden bg-indigo-600 rounded-[40px] shadow-2xl p-12 flex flex-col items-center justify-center text-center rotate-y-180 text-white"
          onClick={onFlip}
        >
          <span className="absolute top-8 text-xs font-black text-white opacity-60 uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full">
            Réponse
          </span>
          <div className="max-h-full overflow-y-auto w-full custom-scrollbar py-8">
            <p className="text-xl md:text-2xl font-bold leading-relaxed">
              {back}
            </p>
            {hint && <p className="mt-4 text-sm font-bold bg-white/15 rounded-2xl px-4 py-2">💡 {hint}</p>}
            {(media || []).map((m, i) => m.kind === 'image'
              ? <img key={i} src={m.src} alt="" className="mt-4 mx-auto max-h-40 rounded-xl border-2 border-white/40" />
              : <audio key={i} controls src={m.src} onClick={(e) => e.stopPropagation()} className="mt-4 mx-auto w-full max-w-xs" />)}
          </div>
          <p className="absolute bottom-8 text-white/40 text-xs font-bold">
            Cliquer pour revenir à la question
          </p>
        </div>
      </div>

      <style jsx>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .transform-style-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.3);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}
