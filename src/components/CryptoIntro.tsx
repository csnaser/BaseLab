import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  textToBytes,
  encodeBase64,
  encodeBase32,
  byteToBinary,
  BASE64_ALPHABET,
} from '../utils/encoding';

interface CryptoIntroProps {
  onComplete: () => void;
}

const TARGET_WORD = 'BASELAB';
const INTRO_DURATION_MS = 5000;

export const CryptoIntro: React.FC<CryptoIntroProps> = ({ onComplete }) => {
  // Phase 0: Binary stream (0 - 1.4s)
  // Phase 1: Base64 / Base32 encoding reveal (1.4s - 2.9s)
  // Phase 2: Decoded BASELAB title lock-in (2.9s - 4.5s)
  // Phase 3: Curtain exit (4.5s - 5.0s)
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [displayWord, setDisplayWord] = useState<string>('QkFTRUx');
  const [lockedCount, setLockedCount] = useState<number>(0);

  // Real RFC 4648 computations for "BASELAB"
  const cryptoData = useMemo(() => {
    const bytes = textToBytes(TARGET_WORD);
    const binaries = Array.from(bytes).map((b) => byteToBinary(b));
    const b64 = encodeBase64(bytes);
    const b32 = encodeBase32(bytes);
    return { binaries, b64, b32 };
  }, []);

  // Deterministic ambient glyph columns for depth background
  const ambientColumns = useMemo(() => {
    const glyphs = [
      '01000010', 'QkFTRQ==', 'IJAVGRKM', '01000001',
      'TWFu', 'MZXW6===', '01010011', 'SGVsbG8=',
      'JBSWY3DP', '01000101', 'TQ==', 'MY======',
    ];
    return Array.from({ length: 12 }, (_, idx) => ({
      id: idx,
      left: `${(idx * 8.5) + 2}%`,
      delay: (idx % 4) * 0.25,
      duration: 4.5 + (idx % 3) * 0.8,
      text: `${glyphs[idx]} ${glyphs[(idx + 5) % glyphs.length]}`,
    }));
  }, []);

  // Master 5-second choreography timeline
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase(2);
      setDisplayWord(TARGET_WORD);
      setLockedCount(TARGET_WORD.length);
      const fastTimer = setTimeout(onComplete, 1200);
      return () => clearTimeout(fastTimer);
    }

    const t1 = setTimeout(() => setPhase(1), 1350);
    const t2 = setTimeout(() => setPhase(2), 2750);
    const t3 = setTimeout(() => setPhase(3), 4450);
    const tDone = setTimeout(() => onComplete(), INTRO_DURATION_MS);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tDone);
    };
  }, [onComplete]);

  // Cipher scramble-to-lock animation during Phase 2
  useEffect(() => {
    if (phase !== 2) return;

    let frame = 0;
    const totalFrames = 24;
    const interval = setInterval(() => {
      frame += 1;
      const locked = Math.min(
        TARGET_WORD.length,
        Math.floor((frame / totalFrames) * (TARGET_WORD.length + 1))
      );
      setLockedCount(locked);

      let nextStr = '';
      for (let i = 0; i < TARGET_WORD.length; i++) {
        if (i < locked) {
          nextStr += TARGET_WORD[i];
        } else {
          const randIdx = (frame * 7 + i * 13) % BASE64_ALPHABET.length;
          nextStr += BASE64_ALPHABET[randIdx];
        }
      }
      setDisplayWord(nextStr);

      if (frame >= totalFrames) {
        setDisplayWord(TARGET_WORD);
        setLockedCount(TARGET_WORD.length);
        clearInterval(interval);
      }
    }, 45);

    return () => clearInterval(interval);
  }, [phase]);

  const splitPadding = (encoded: string) => {
    const padStart = encoded.indexOf('=');
    if (padStart === -1) return { body: encoded, pad: '' };
    return { body: encoded.slice(0, padStart), pad: encoded.slice(padStart) };
  };

  const b64Parts = splitPadding(cryptoData.b64);
  const b32Parts = splitPadding(cryptoData.b32);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={
        phase === 3
          ? { opacity: 0, scale: 1.04, filter: 'blur(8px)' }
          : { opacity: 1, scale: 1, filter: 'blur(0px)' }
      }
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#080B12] flex flex-col items-center justify-center overflow-hidden select-none px-4"
      aria-label="BaseLab Cryptography Intro"
    >
      {/* Subtle cryptographic grid */}
      <div className="absolute inset-0 lab-grid-bg opacity-80 pointer-events-none" />

      {/* Layered atmospheric cyan / blue / violet aura */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{
          opacity: phase >= 2 ? 0.9 : 0.55,
          scale: phase >= 2 ? 1.15 : 0.95,
        }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-[#35D9F5]/15 via-[#397BFF]/12 to-[#9B7BFF]/15 blur-3xl pointer-events-none"
      />

      {/* Ambient drifting cipher glyphs in background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.14]">
        {ambientColumns.map((col) => (
          <motion.div
            key={col.id}
            initial={{ y: '-20%', opacity: 0 }}
            animate={{ y: '115%', opacity: [0, 0.8, 0.8, 0] }}
            transition={{
              duration: col.duration,
              delay: col.delay,
              ease: 'linear',
              repeat: Infinity,
            }}
            style={{ left: col.left }}
            className="absolute top-0 font-mono text-[10px] sm:text-xs text-[#35D9F5] tracking-widest [writing-mode:vertical-rl]"
          >
            {col.text}
          </motion.div>
        ))}
      </div>

      {/* Central Cryptographic Stage */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-2xl text-center">
        {/* Animated Geometric Cipher Seal */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 mb-8 flex items-center justify-center">
          {/* Outer rotating segmented ring */}
          <motion.svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full"
            initial={{ rotate: -45, opacity: 0 }}
            animate={{
              rotate: phase >= 2 ? 90 : 20,
              opacity: 1,
            }}
            transition={{ duration: 2.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="url(#cipherRingGrad)"
              strokeWidth="1.5"
              strokeDasharray="18 8 6 8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
            />
            <defs>
              <linearGradient id="cipherRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#35D9F5" />
                <stop offset="55%" stopColor="#397BFF" />
                <stop offset="100%" stopColor="#9B7BFF" />
              </linearGradient>
            </defs>
          </motion.svg>

          {/* Inner counter-rotating hexagon */}
          <motion.svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full"
            initial={{ rotate: 30, scale: 0.85, opacity: 0 }}
            animate={{
              rotate: phase >= 1 ? 0 : 30,
              scale: phase >= 2 ? 1.04 : 1,
              opacity: 1,
            }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.polygon
              points="60,16 98,38 98,82 60,104 22,82 22,38"
              fill="rgba(8, 11, 18, 0.75)"
              stroke={phase >= 2 ? '#35D9F5' : '#397BFF'}
              strokeWidth="1.75"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
            />
          </motion.svg>

          {/* Center Bit / Base Emblem */}
          <motion.div
            key={phase >= 2 ? 'locked' : phase === 1 ? 'encode' : 'bits'}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 font-mono font-bold text-center"
          >
            {phase === 0 && (
              <span className="text-xs tracking-widest text-[#35D9F5]">010010</span>
            )}
            {phase === 1 && (
              <span className="text-xs tracking-wider text-[#9B7BFF]">64 · 32</span>
            )}
            {phase >= 2 && (
              <span className="text-lg font-display font-extrabold tracking-tight text-white">
                B<span className="text-[#35D9F5]">L</span>
              </span>
            )}
          </motion.div>
        </div>

        {/* Dynamic Phase Stage Display */}
        <div className="min-h-[140px] flex flex-col items-center justify-center w-full">
          <AnimatePresence mode="wait">
            {phase === 0 && (
              <motion.div
                key="phase-binary"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="space-y-4 w-full"
              >
                <div className="text-[11px] font-mono tracking-[0.28em] uppercase text-slate-400">
                  UTF-8 Bit Stream
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl mx-auto">
                  {cryptoData.binaries.map((bin, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.09, duration: 0.28 }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-[#35D9F5]/30 font-mono text-xs sm:text-sm text-[#35D9F5] tabular-nums shadow-[0_0_12px_rgba(53,217,245,0.12)]"
                    >
                      {bin}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            )}

            {phase === 1 && (
              <motion.div
                key="phase-cipher"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.38 }}
                className="space-y-4 w-full max-w-lg mx-auto"
              >
                <div className="text-[11px] font-mono tracking-[0.28em] uppercase text-slate-400">
                  RFC 4648 Transformation
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Base64 Real Encoding */}
                  <motion.div
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="p-3.5 rounded-xl bg-slate-900/85 border border-[#35D9F5]/45 shadow-[0_0_20px_rgba(53,217,245,0.14)]"
                  >
                    <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                      Base64 · 6-Bit
                    </div>
                    <div className="font-mono text-base sm:text-lg font-bold tracking-wider">
                      <span className="text-white">{b64Parts.body}</span>
                      <span className="text-[#35D9F5]">{b64Parts.pad}</span>
                    </div>
                  </motion.div>

                  {/* Base32 Real Encoding */}
                  <motion.div
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="p-3.5 rounded-xl bg-slate-900/85 border border-[#397BFF]/45 shadow-[0_0_20px_rgba(57,123,255,0.14)]"
                  >
                    <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                      Base32 · 5-Bit
                    </div>
                    <div className="font-mono text-base sm:text-lg font-bold tracking-wider">
                      <span className="text-white">{b32Parts.body}</span>
                      <span className="text-[#397BFF]">{b32Parts.pad}</span>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {phase >= 2 && (
              <motion.div
                key="phase-reveal"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {/* Decoded Glowing Wordmark */}
                <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-[0.14em] text-white">
                  {displayWord.split('').map((char, idx) => {
                    const isLabPart = idx >= 4;
                    const isLocked = idx < lockedCount;
                    return (
                      <span
                        key={idx}
                        className={`inline-block transition-colors duration-150 ${
                          !isLocked
                            ? 'text-[#9B7BFF] font-mono'
                            : isLabPart
                            ? 'text-[#35D9F5] drop-shadow-[0_0_22px_rgba(53,217,245,0.55)]'
                            : 'text-white'
                        }`}
                      >
                        {char}
                      </span>
                    );
                  })}
                </h1>

                {/* Subtle glowing divider line */}
                <motion.div
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="h-px w-56 sm:w-72 mx-auto bg-gradient-to-r from-transparent via-[#35D9F5] to-transparent"
                />

                {/* Clean Subtitle */}
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.35 }}
                  className="font-mono text-xs sm:text-sm tracking-[0.25em] uppercase text-slate-400"
                >
                  Base64 <span className="text-[#35D9F5]">·</span> Base32 <span className="text-[#397BFF]">·</span> Cryptography
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Prominent Creator Signature — visible from frame 1 */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 font-mono text-sm sm:text-base tracking-[0.18em] text-slate-300"
        >
          <span>By </span>
          <span className="text-[#35D9F5] font-bold drop-shadow-[0_0_12px_rgba(53,217,245,0.45)]">
            Agent N
          </span>
          <span className="text-slate-500"> , </span>
          <span className="text-[#9B7BFF] font-bold drop-shadow-[0_0_12px_rgba(155,123,255,0.45)]">
            Agent O
          </span>
        </motion.div>

        {/* Sleek 5-Second Progress Bar */}
        <div className="mt-5 w-52 sm:w-64 h-1 rounded-full bg-slate-800/90 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: INTRO_DURATION_MS / 1000, ease: 'linear' }}
            style={{ transformOrigin: 'left' }}
            className="h-full w-full bg-gradient-to-r from-[#35D9F5] via-[#397BFF] to-[#9B7BFF] shadow-[0_0_12px_rgba(53,217,245,0.6)]"
          />
        </div>
      </div>

      {/* Subtle Skip Button */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-6 right-6 z-20 px-3.5 py-1.5 rounded-lg text-xs font-mono text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700 bg-slate-900/60 backdrop-blur-sm transition-colors cursor-pointer"
      >
        Skip
      </button>
    </motion.div>
  );
};
