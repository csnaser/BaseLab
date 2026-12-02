import React, { useMemo } from 'react';
import { motion } from 'motion/react';

interface CryptoBackdropProps {
  accent?: 'base64' | 'base32';
}

export const CryptoBackdrop: React.FC<CryptoBackdropProps> = ({ accent = 'base64' }) => {
  // Subtle, sparse pulsing geometric squares along the outer margins
  const glowingSquares: Array<{
    id: number;
    left: string;
    top: string;
    size: number;
    color: 'cyan' | 'blue' | 'violet';
    delay: number;
    duration: number;
    label: string;
  }> = useMemo(
    () => [
      { id: 1, left: '5%', top: '16%', size: 44, color: 'cyan', delay: 0, duration: 6.0, label: '01' },
      { id: 2, left: '10%', top: '58%', size: 44, color: 'violet', delay: 2.2, duration: 6.8, label: '' },
      { id: 3, left: '6%', top: '82%', size: 44, color: 'blue', delay: 1.4, duration: 6.4, label: '==' },
      { id: 4, left: '86%', top: '18%', size: 44, color: 'cyan', delay: 0.9, duration: 6.2, label: '64' },
      { id: 5, left: '91%', top: '52%', size: 44, color: 'blue', delay: 2.8, duration: 6.6, label: '' },
      { id: 6, left: '84%', top: '80%', size: 44, color: 'violet', delay: 1.7, duration: 7.0, label: '32' },
    ],
    []
  );

  // Subtle vertical drifting cipher columns on the far edges only
  const cipherColumns = useMemo(() => {
    const glyphs = [
      '01000010 · QkFTRQ==',
      'IJAVGRKM · 01000001',
      'TWFu · MZXW6===',
      'SGVsbG8= · JBSWY3DP',
    ];
    const positions = ['4%', '13%', '86%', '94%'];
    return positions.map((left, idx) => ({
      id: idx,
      left,
      delay: idx * 1.4,
      duration: 13 + idx * 1.8,
      text: glyphs[idx],
    }));
  }, []);

  const colorStyles = {
    cyan: 'bg-[#35D9F5]/6 border-[#35D9F5]/20 text-[#35D9F5]/60',
    blue: 'bg-[#397BFF]/6 border-[#397BFF]/20 text-[#6ba0ff]/60',
    violet: 'bg-[#9B7BFF]/6 border-[#9B7BFF]/20 text-[#b79fff]/60',
  } as const;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* 1. Soft Cryptographic Square Grid */}
      <div className="absolute inset-0 lab-grid-bg opacity-45" />

      {/* 2. Calm Atmospheric Top Glow */}
      <motion.div
        animate={{
          opacity: [0.35, 0.52, 0.35],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute -top-28 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full blur-3xl transition-colors duration-700 ${
          accent === 'base64'
            ? 'bg-gradient-to-b from-[#35D9F5]/14 via-[#397BFF]/6 to-transparent'
            : 'bg-gradient-to-b from-[#397BFF]/16 via-[#9B7BFF]/7 to-transparent'
        }`}
      />

      {/* 3. Subtle Sparse Glowing Squares */}
      {glowingSquares.map((sq) => (
        <motion.div
          key={sq.id}
          initial={{ opacity: 0.05 }}
          animate={{
            opacity: [0.05, 0.28, 0.07],
            scale: [0.98, 1.02, 0.98],
          }}
          transition={{
            duration: sq.duration,
            delay: sq.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{
            left: sq.left,
            top: sq.top,
            width: sq.size,
            height: sq.size,
          }}
          className={`absolute rounded-lg border flex items-center justify-center font-mono text-[10px] tracking-wider ${colorStyles[sq.color]}`}
        >
          {sq.label}
        </motion.div>
      ))}

      {/* 4. Faint Outer Cipher Columns */}
      <div className="absolute inset-0 overflow-hidden opacity-[0.07]">
        {cipherColumns.map((col) => (
          <motion.div
            key={col.id}
            initial={{ y: '-25%', opacity: 0 }}
            animate={{ y: '115%', opacity: [0, 0.8, 0.8, 0] }}
            transition={{
              duration: col.duration,
              delay: col.delay,
              ease: 'linear',
              repeat: Infinity,
            }}
            style={{ left: col.left }}
            className="absolute top-0 font-mono text-[11px] text-[#35D9F5] tracking-widest [writing-mode:vertical-rl]"
          >
            {col.text}
          </motion.div>
        ))}
      </div>

      {/* Soft Radial Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(8,11,18,0.72)_100%)]" />
    </div>
  );
};
