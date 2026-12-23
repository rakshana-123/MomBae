import React from 'react';
import { motion } from 'framer-motion';

interface BabyAvatarProps {
  isSpeaking: boolean;
  mouthOpen?: number;
  mood?: string;
  babyNickname?: string;
  week?: number;
  size?: 'sm' | 'md';
}

export const BabyAvatar: React.FC<BabyAvatarProps> = ({
  isSpeaking,
  mouthOpen = 0,
  mood = 'happy',
  babyNickname = 'Little One',
  week = 12,
  size = 'md',
}) => {
  const isCalm = mood === 'calm';
  const isExcited = mood === 'excited';
  const isSmall = size === 'sm';

  const clampedMouth = Math.max(0, Math.min(1, mouthOpen));
  const mouthRy = isSpeaking ? 2.6 + clampedMouth * 4.2 : 0;
  const mouthRx = isSpeaking ? 5.2 + clampedMouth * 2.2 : 0;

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
        className={`absolute rounded-full bg-gradient-to-br from-warm-rose/45 via-warm-cream/60 to-baby-blue/40 blur-md ${
          isSmall ? 'h-28 w-28' : 'h-44 w-44'
        }`}
      />

      {/* Soundwave rings when speaking */}
      {isSpeaking && (
        <>
          <motion.div
            initial={{ scale: 0.9, opacity: 0.7 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            className={`absolute rounded-full border-2 border-warm-rose/60 ${
              isSmall ? 'h-24 w-24' : 'h-40 w-40'
            }`}
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 1.4, delay: 0.5, repeat: Infinity, ease: 'easeOut' }}
            className={`absolute rounded-full border-2 border-baby-blue/50 ${
              isSmall ? 'h-24 w-24' : 'h-40 w-40'
            }`}
          />
        </>
      )}

      {/* Main animated SVG character */}
      <motion.div
        animate={
          isSpeaking
            ? {
                y: [0, isExcited ? -6 : -4, 0],
                rotate: isExcited ? [-3, 3, -3] : [-1, 1, -1],
              }
            : { y: [0, -3, 0] }
        }
        transition={{ duration: isSpeaking ? 0.85 : 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className={`relative z-10 flex items-center justify-center rounded-full bg-gradient-to-b from-warm-cream to-white shadow-md border-2 border-warm-rose/40 ${
          isSmall ? 'h-24 w-24' : 'h-40 w-40'
        }`}
      >
        <svg
          viewBox="0 0 140 140"
          className={isSmall ? 'h-20 w-20' : 'h-32 w-32'}
          aria-label={`${babyNickname} animated avatar`}
        >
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

          {/* Expressive eyebrows */}
          <path
            d={isExcited ? 'M 51 54 Q 57 50 63 54' : 'M 52 56 Q 57 54 62 56'}
            fill="none"
            stroke="#6D5852"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d={isExcited ? 'M 77 54 Q 83 50 89 54' : 'M 78 56 Q 83 54 88 56'}
            fill="none"
            stroke="#6D5852"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Rosy cheeks (glow brighter when excited or speaking) */}
          <circle
            cx="48"
            cy="73"
            r={isExcited ? 6.2 : 5.5}
            fill="#E9B8A9"
            opacity={isSpeaking || isExcited ? 0.85 : 0.6}
          />
          <circle
            cx="92"
            cy="73"
            r={isExcited ? 6.2 : 5.5}
            fill="#E9B8A9"
            opacity={isSpeaking || isExcited ? 0.85 : 0.6}
          />

          {/* Eyes */}
          {isCalm ? (
            <>
              <path d="M 52 63 Q 57 67 62 63" fill="none" stroke="#435E59" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M 78 63 Q 83 67 88 63" fill="none" stroke="#435E59" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="57" cy="63" r={isExcited ? 3.8 : 3.4} fill="#435E59" />
              <circle cx="58.2" cy="61.6" r="1.2" fill="#FFFFFF" />
              {isExcited && <circle cx="55.8" cy="64.5" r="0.7" fill="#FFFFFF" />}
              <circle cx="83" cy="63" r={isExcited ? 3.8 : 3.4} fill="#435E59" />
              <circle cx="84.2" cy="61.6" r="1.2" fill="#FFFFFF" />
              {isExcited && <circle cx="81.8" cy="64.5" r="0.7" fill="#FFFFFF" />}
            </>
          )}

          {/* Synchronized Mouth */}
          {isSpeaking ? (
            <motion.ellipse
              cx="70"
              cy="79"
              rx={mouthRx}
              ry={mouthRy}
              fill="#C97A7E"
              stroke="#8E4E52"
              strokeWidth="1.2"
              animate={{ ry: mouthRy, rx: mouthRx }}
              transition={{ duration: 0.09, ease: 'easeOut' }}
            />
          ) : (
            <path
              d={isExcited ? 'M 60 77 Q 70 87 80 77' : 'M 62 78 Q 70 85 78 78'}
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
            animate={isSpeaking ? { y: [-2, -10, -2], opacity: [0.7, 1, 0.7] } : { opacity: 0.6 }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        </svg>
      </motion.div>

      <div className="relative z-10 mt-2.5 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-sage/70 px-3 py-1 text-xs font-medium text-deep-sage">
          {babyNickname} • Week {week}
        </span>
      </div>
    </div>
  );
};
