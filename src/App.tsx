import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  textToBytes,
  encodeBase64,
  encodeBase32,
  triggerDownload,
  BASE64_ALPHABET,
  BASE32_ALPHABET,
} from './utils/encoding';
import {
  Copy,
  Check,
  Download,
  Trash2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { CryptoIntro } from './components/CryptoIntro';
import { CryptoBackdrop } from './components/CryptoBackdrop';

export default function App() {
  // 5-second Cryptography Intro state
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  // Step 1: Method
  const [method, setMethod] = useState<'base64' | 'base32'>('base64');

  // Step 2: Text Input
  const [inputText, setInputText] = useState<string>('');

  // Step 3: Results
  const [encodedResult, setEncodedResult] = useState<{
    id: number;
    method: 'base64' | 'base32';
    text: string;
    originalBytesCount: number;
    encodedLength: number;
  } | null>(null);

  // Scramble-to-lock visual state for the encoded output (like the intro)
  const [animatedOutput, setAnimatedOutput] = useState<string>('');
  const [isScrambling, setIsScrambling] = useState<boolean>(false);

  // Seal pulse counter when encoding
  const [encodePulse, setEncodePulse] = useState<number>(0);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live UTF-8 byte count
  const liveBytesCount = useMemo(() => textToBytes(inputText).length, [inputText]);

  // Cipher scramble-to-lock animation whenever a new encodedResult is generated
  useEffect(() => {
    if (!encodedResult) {
      setAnimatedOutput('');
      setIsScrambling(false);
      return;
    }

    const target = encodedResult.text;
    const alphabet = encodedResult.method === 'base64' ? BASE64_ALPHABET : BASE32_ALPHABET;

    // For very long outputs, skip character-by-character scrambling to stay instant
    if (target.length > 240) {
      setAnimatedOutput(target);
      setIsScrambling(false);
      return;
    }

    setIsScrambling(true);
    let frame = 0;
    const totalFrames = 14;

    const interval = setInterval(() => {
      frame += 1;
      const lockedCount = Math.floor((frame / totalFrames) * target.length);

      let nextStr = '';
      for (let i = 0; i < target.length; i++) {
        if (i < lockedCount || target[i] === '=') {
          nextStr += target[i];
        } else {
          nextStr += alphabet[(frame * 7 + i * 11) % alphabet.length];
        }
      }
      setAnimatedOutput(nextStr);

      if (frame >= totalFrames) {
        setAnimatedOutput(target);
        setIsScrambling(false);
        clearInterval(interval);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [encodedResult]);

  // Execute Encoding
  const handleEncode = () => {
    const bytes = textToBytes(inputText);
    const encoded = method === 'base64' ? encodeBase64(bytes) : encodeBase32(bytes);
    setEncodePulse((p) => p + 1);
    setEncodedResult({
      id: Date.now(),
      method,
      text: encoded,
      originalBytesCount: bytes.length,
      encodedLength: encoded.length,
    });
  };

  // Clear All
  const handleClear = () => {
    setInputText('');
    setEncodedResult(null);
  };

  // Copy helper
  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Format bytes
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Split trailing '=' padding for cyan/blue highlight
  const splitPadding = (encoded: string) => {
    const padStart = encoded.indexOf('=');
    if (padStart === -1) return { body: encoded, pad: '' };
    return { body: encoded.slice(0, padStart), pad: encoded.slice(padStart) };
  };

  const activeOutputParts = splitPadding(animatedOutput || encodedResult?.text || '');
  const resultMethod = encodedResult?.method ?? method;

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex flex-col antialiased selection:bg-[#35D9F5]/25 selection:text-[#35D9F5] relative overflow-x-hidden">
      <AnimatePresence>
        {showIntro && <CryptoIntro onComplete={handleIntroComplete} />}
      </AnimatePresence>

      {/* Rich Animated Cryptographic Background (z-0 above #080B12 canvas, below z-10 content) */}
      <CryptoBackdrop accent={method} />

      {/* Main Single Page Container */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={showIntro ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full flex-grow flex flex-col justify-between"
      >
        <main className="space-y-8">
          {/* Header with Mini Animated Cryptographic Seal */}
          <div className="text-center flex flex-col items-center">
            {/* Compact rotating cipher seal matching the intro */}
            <div className="relative w-16 h-16 mb-4 flex items-center justify-center">
              <motion.svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="url(#mainSealGrad)"
                  strokeWidth="2"
                  strokeDasharray="18 8 6 8"
                />
                <defs>
                  <linearGradient id="mainSealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#35D9F5" />
                    <stop offset="55%" stopColor="#397BFF" />
                    <stop offset="100%" stopColor="#9B7BFF" />
                  </linearGradient>
                </defs>
              </motion.svg>

              <motion.svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full"
                animate={{
                  rotate: method === 'base64' ? 0 : 60,
                  scale: encodePulse > 0 ? [1, 1.08, 1] : 1,
                }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <polygon
                  points="60,16 98,38 98,82 60,104 22,82 22,38"
                  fill="rgba(8, 11, 18, 0.8)"
                  stroke={method === 'base64' ? '#35D9F5' : '#397BFF'}
                  strokeWidth="2"
                />
              </motion.svg>

              <span className="relative z-10 font-mono text-xs font-bold tracking-wider text-white">
                {method === 'base64' ? '64' : '32'}
              </span>
            </div>

            <div className="text-xs font-mono tracking-[0.25em] uppercase text-[#35D9F5] mb-2">
              Cryptography Demonstration
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
              BASE<span className="text-[#35D9F5]">LAB</span>
            </h1>
          </div>

          {/* STEP 1 — SELECT ENCODING METHOD */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={showIntro ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-slate-800 text-cyan-400 flex items-center justify-center text-[11px] font-bold">
                  1
                </span>
                <span>Select Encoding Method</span>
              </span>
              <span className="text-xs font-mono text-slate-500">RFC 4648</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {/* Base64 Option */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setMethod('base64')}
                className={`aspect-[5/4] sm:aspect-auto sm:py-6 px-4 rounded-2xl border flex flex-col items-center justify-center text-center gap-1.5 transition-colors cursor-pointer relative ${
                  method === 'base64'
                    ? 'bg-slate-900/90 border-[#35D9F5] shadow-[0_0_20px_rgba(53,217,245,0.18)]'
                    : 'bg-slate-900/45 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <span className={`text-xl sm:text-2xl font-display font-bold ${method === 'base64' ? 'text-white' : 'text-slate-300'}`}>
                  Base64
                </span>
                <span className={`text-[11px] sm:text-xs font-mono whitespace-nowrap ${
                  method === 'base64' ? 'text-[#35D9F5] font-semibold' : 'text-slate-500'
                }`}>
                  6 Bits / Char
                </span>
              </motion.button>

              {/* Base32 Option */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setMethod('base32')}
                className={`aspect-[5/4] sm:aspect-auto sm:py-6 px-4 rounded-2xl border flex flex-col items-center justify-center text-center gap-1.5 transition-colors cursor-pointer relative ${
                  method === 'base32'
                    ? 'bg-slate-900/90 border-[#397BFF] shadow-[0_0_20px_rgba(57,123,255,0.18)]'
                    : 'bg-slate-900/45 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <span className={`text-xl sm:text-2xl font-display font-bold ${method === 'base32' ? 'text-white' : 'text-slate-300'}`}>
                  Base32
                </span>
                <span className={`text-[11px] sm:text-xs font-mono whitespace-nowrap ${
                  method === 'base32' ? 'text-[#397BFF] font-semibold' : 'text-slate-500'
                }`}>
                  5 Bits / Char
                </span>
              </motion.button>
            </div>
          </motion.section>

          {/* STEP 2 — ENTER TEXT + LIVE ANIMATED UTF-8 BIT BLOCKS */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={showIntro ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-slate-800 text-cyan-400 flex items-center justify-center text-[11px] font-bold">
                  2
                </span>
                <span>Enter Text Payload</span>
              </span>

              {/* Reset / Clear Button */}
              {(inputText || encodedResult) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs font-mono text-slate-400 hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Experiment</span>
                </button>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 backdrop-blur-sm">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Enter or paste your text here..."
                rows={4}
                className="w-full bg-[#080B12] border border-slate-800 focus:border-[#35D9F5] rounded-xl p-4 text-sm font-mono text-slate-100 placeholder-slate-600 outline-none transition-colors resize-y"
              />

              <div className="flex items-center justify-end text-xs font-mono text-slate-400 tabular-nums">
                <strong className="text-white mr-1">{inputText.length}</strong> chars ·{' '}
                <strong className={`mx-1 ${method === 'base64' ? 'text-[#35D9F5]' : 'text-[#397BFF]'}`}>
                  {liveBytesCount}
                </strong>{' '}
                UTF-8 bytes
              </div>
            </div>
          </motion.section>

          {/* STEP 3 — ENCODE BUTTON */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={showIntro ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.button
              type="button"
              whileHover={inputText ? { scale: 1.01 } : undefined}
              whileTap={inputText ? { scale: 0.985 } : undefined}
              onClick={handleEncode}
              disabled={!inputText}
              className={`w-full py-4 rounded-2xl font-display font-bold text-sm tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg ${
                method === 'base64'
                  ? 'bg-[#35D9F5] hover:bg-[#68e3fa] text-[#080B12] shadow-[0_0_25px_rgba(53,217,245,0.35)]'
                  : 'bg-[#397BFF] hover:bg-[#5b92ff] text-white shadow-[0_0_25px_rgba(57,123,255,0.35)]'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <span>ENCODE WITH {method.toUpperCase()}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </motion.section>

          {/* RESULTS SECTION WITH CIPHER LOCK-IN ANIMATION */}
          <AnimatePresence mode="wait">
            {encodedResult && (
              <motion.section
                key={encodedResult.id}
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <div
                  className={`rounded-2xl p-6 bg-slate-900/85 border shadow-2xl space-y-4 backdrop-blur-sm ${
                    resultMethod === 'base64'
                      ? 'border-[#35D9F5]/45 shadow-[0_0_30px_rgba(53,217,245,0.12)]'
                      : 'border-[#397BFF]/45 shadow-[0_0_30px_rgba(57,123,255,0.12)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-lg font-bold text-white">
                        {resultMethod.toUpperCase()} Encoded Output
                      </h2>
                      <span className="text-xs font-mono text-slate-400">
                        · UTF-8 Text
                      </span>
                    </div>

                    {/* Copy & Download Actions */}
                    <div className="flex items-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => copyText(encodedResult.text, 'enc')}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                      >
                        {copiedKey === 'enc' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Result</span>
                          </>
                        )}
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() =>
                          triggerDownload(
                            encodedResult.text,
                            `baselab-${resultMethod}-${Date.now()}.txt`
                          )
                        }
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download TXT</span>
                      </motion.button>
                    </div>
                  </div>

                  {/* Monospace Encoded Text Area with Cipher Lock-in & Padding Highlight */}
                  <div className="relative">
                    <div className="bg-[#080B12] border border-slate-800 rounded-xl p-4 font-mono text-xs sm:text-sm break-all max-h-48 overflow-y-auto select-all leading-relaxed">
                      <span className={isScrambling ? 'text-[#9B7BFF]' : 'text-white'}>
                        {activeOutputParts.body}
                      </span>
                      {activeOutputParts.pad && (
                        <span
                          className={
                            resultMethod === 'base64'
                              ? 'text-[#35D9F5] font-bold drop-shadow-[0_0_8px_rgba(53,217,245,0.5)]'
                              : 'text-[#397BFF] font-bold drop-shadow-[0_0_8px_rgba(57,123,255,0.5)]'
                          }
                        >
                          {activeOutputParts.pad}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Animated Metric Boxes Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                    {[
                      {
                        label: 'Original Size',
                        value: formatSize(encodedResult.originalBytesCount),
                        accent: 'text-white',
                      },
                      {
                        label: 'Output Length',
                        value: `${encodedResult.encodedLength.toLocaleString()} chars`,
                        accent: 'text-white',
                      },
                      {
                        label: 'Size Overhead',
                        value:
                          encodedResult.originalBytesCount > 0
                            ? `+${(((encodedResult.encodedLength / encodedResult.originalBytesCount) - 1) * 100).toFixed(1)}%`
                            : '0.0%',
                        accent: resultMethod === 'base64' ? 'text-[#35D9F5]' : 'text-[#397BFF]',
                      },
                      {
                        label: 'Specification',
                        value: 'RFC 4648',
                        accent: 'text-slate-300',
                      },
                    ].map((metric, idx) => (
                      <motion.div
                        key={metric.label}
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: idx * 0.05, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="p-3 rounded-xl bg-[#080B12]/90 border border-slate-800/90"
                      >
                        <div className="text-slate-400 mb-1">{metric.label}</div>
                        <div className={`font-bold ${metric.accent}`}>{metric.value}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>

        {/* Minimal Footer */}
        <footer className="mt-12 pt-6 border-t border-slate-800/80 text-center text-xs font-mono text-slate-500 space-y-2.5">
          <div className="text-sm font-mono tracking-wide text-slate-300">
            By{' '}
            <span className="text-[#35D9F5] font-semibold">Agent N</span>
            <span className="text-slate-500"> , </span>
            <span className="text-[#9B7BFF] font-semibold">Agent O</span>
          </div>
          <div>BASELAB · Cryptography Presentation Demonstration · RFC 4648 Compliant</div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-600">
            <span>Local in-browser UTF-8 processing · No server upload</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-[#35D9F5] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Replay Intro</span>
            </button>
          </div>
        </footer>
      </motion.div>
    </div>
  );
}
