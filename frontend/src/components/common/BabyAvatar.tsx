import React from 'react';
import { motion } from 'framer-motion';

interface BabyAvatarProps {
  isSpeaking: boolean;
  mood?: string;
  babyNickname?: string;
  week?: number;
}

export const BabyAvatar: React.FC<BabyAvatarProps> = ({
  isSpeaking,
  mood = 'happy',
  babyNickname = 'Little One',
  week = 12,
}) => {
  const isCalm = mood === 'calm';
  const isExcited = mood === 'excited';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Gentle breathing / speaking halo */}
      <motion.div
        animate={
          isSpeaking
            ? { scale: [1, 1.12, 1], opacity: [0.45, 0.85, 0.45] }
            : { scale: [1, 1.05, 1], opacity: [0.25, 0.45, 0.25] }
        }
        transition={{ duration: isSpeaking ? 1.1 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute h-44 w-44 rounded-full bg-gradient-to-br from-warm-rose/45 via-warm-cream/60 to-baby-blue/40 blur-md"
      />

      {/* Soundwave rings when speaking */}
      {isSpeaking && (
        <>
          <motion.div
            initial={{ scale: 0.9, opacity: 0.7 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className="absolute h-40 w-40 rounded-full border-2 border-warm-rose/60"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 1.4, delay: 0.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute h-40 w-40 rounded-full border-2 border-baby-blue/50"
          />
        </>
      )}

      {/* Main animated SVG character */}
      <motion.div
        animate={
          isSpeaking
            ? { y: [0, -5, 0], rotate: isExcited ? [-2, 2, -2] : [0, 1, 0] }
            : { y: [0, -4, 0] }
        }
        transition={{ duration: isSpeaking ? 0.9 : 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-b from-warm-cream to-white shadow-md border-2 border-warm-rose/40"
      >
        <svg viewBox="0 0 140 140" className="h-32 w-32" aria-label={`${babyNickname} animated avatar`}>
          {/* Cozy swaddle / cloud */}
          <ellipse cx="70" cy="112" rx="40" ry="20" fill="#DDECE3" />
          <ellipse cx="70" cy="110" rx="34" ry="16" fill="#F6EAD7" />

          {/* Baby head */}
          <circle cx="70" cy="68" r="34" fill="#FCE5D8" stroke="#E9B8A9" strokeWidth="2" />

          {/* Little hair curl */}
          <path
            d="M 64 35 Q 70 25 77 33 Q 73 39 68 37"
            fill="none"
            stroke="#8D6E63"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Rosy cheeks */}
          <circle cx="48" cy="73" r="5.5" fill="#E9B8A9" opacity="0.65" />
          <circle cx="92" cy="73" r="5.5" fill="#E9B8A9" opacity="0.65" />

          {/* Eyes */}
          {isCalm ? (
            <>
              <path d="M 52 63 Q 57 67 62 63" fill="none" stroke="#435E59" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M 78 63 Q 83 67 88 63" fill="none" stroke="#435E59" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="57" cy="63" r="3.4" fill="#435E59" />
              <circle cx="58.2" cy="61.8" r="1.1" fill="#FFFFFF" />
              <circle cx="83" cy="63" r="3.4" fill="#435E59" />
              <circle cx="84.2" cy="61.8" r="1.1" fill="#FFFFFF" />
            </>
          )}

          {/* Animated Mouth */}
          {isSpeaking ? (
            <motion.ellipse
              cx="70"
              cy="79"
              rx="6"
              ry="4"
              fill="#C97A7E"
              animate={{ ry: [2.5, 5.5, 3, 5, 2.5] }}
              transition={{ duration: 0.45, repeat: Infinity }}
            />
          ) : (
            <path
              d="M 62 78 Q 70 85 78 78"
              fill="none"
              stroke="#435E59"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}

          {/* Tiny floating heart */}
          <motion.path
            d="M 108 38 C 108 34, 113 34, 113 38 C 113 42, 108 45, 108 45 C 108 45, 103 42, 103 38 C 103 34, 108 34, 108 38 Z"
            fill="#E9B8A9"
            animate={isSpeaking ? { y: [-2, -9, -2], opacity: [0.6, 1, 0.6] } : { opacity: 0.6 }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </svg>
      </motion.div>

      <div className="relative z-10 mt-3 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-sage/70 px-3 py-1 text-xs font-medium text-deep-sage">
          {babyNickname} • Week {week}
        </span>
      </div>
    </div>
  );
};
