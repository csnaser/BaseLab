/**
 * BaseLab - Cryptography Encoding & Decoding Core Engine
 * Standard RFC 4648 implementation for Base64 and Base32.
 * Fully supports Unicode (UTF-8), binary byte streams, and robust error validation.
 */

// RFC 4648 Base64 alphabet
export const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// RFC 4648 Base32 alphabet
export const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// Reverse lookup maps for fast and strict decoding
const BASE64_LOOKUP = new Map<string, number>();
for (let i = 0; i < BASE64_ALPHABET.length; i++) {
  BASE64_LOOKUP.set(BASE64_ALPHABET[i], i);
}

const BASE32_LOOKUP = new Map<string, number>();
for (let i = 0; i < BASE32_ALPHABET.length; i++) {
  BASE32_LOOKUP.set(BASE32_ALPHABET[i], i);
  // Also support lowercase letters gracefully
  BASE32_LOOKUP.set(BASE32_ALPHABET[i].toLowerCase(), i);
}

/**
 * Converts a UTF-8 text string into a Uint8Array of bytes using native TextEncoder.
 */
export function textToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/**
 * Converts a Uint8Array of bytes into a UTF-8 text string using native TextDecoder.
 */
export function bytesToText(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/**
 * Formats a byte as an 8-bit binary string (e.g. 72 -> "01001000")
 */
export function byteToBinary(byte: number): string {
  return byte.toString(2).padStart(8, '0');
}

/**
 * Formats a byte array as a spaced binary string
 */
export function bytesToBinaryString(bytes: Uint8Array, limit?: number): string {
  const slice = limit ? bytes.slice(0, limit) : bytes;
  const binaryArr = Array.from(slice).map(b => byteToBinary(b));
  if (limit && bytes.length > limit) {
    binaryArr.push(`... (+${bytes.length - limit} more bytes)`);
  }
  return binaryArr.join(' ');
}

/**
 * Formats bytes as hexadecimal string (e.g. "48 65 6C 6C 6F")
 */
export function bytesToHexString(bytes: Uint8Array, limit?: number): string {
  const slice = limit ? bytes.slice(0, limit) : bytes;
  const hexArr = Array.from(slice).map(b => b.toString(16).padStart(2, '0').toUpperCase());
  if (limit && bytes.length > limit) {
    hexArr.push(`... (+${bytes.length - limit} more)`);
  }
  return hexArr.join(' ');
}

/**
 * Encodes raw bytes to RFC 4648 Base64 string.
 */
export function encodeBase64(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  let result = '';
  const len = bytes.length;

  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;

    const remaining = len - i;

    // 24-bit quantum block
    const triplet = (b0 << 16) | (b1 << 8) | b2;

    const c0 = (triplet >> 18) & 0x3f;
    const c1 = (triplet >> 12) & 0x3f;
    const c2 = (triplet >> 6) & 0x3f;
    const c3 = triplet & 0x3f;

    result += BASE64_ALPHABET[c0];
    result += BASE64_ALPHABET[c1];
    result += remaining > 1 ? BASE64_ALPHABET[c2] : '=';
    result += remaining > 2 ? BASE64_ALPHABET[c3] : '=';
  }

  return result;
}

export interface DecodeResult {
  success: boolean;
  bytes?: Uint8Array;
  text?: string;
  error?: string;
  isTextDecodable?: boolean;
}

/**
 * Decodes an RFC 4648 Base64 string back to Uint8Array.
 * Throws or returns detailed validation errors if invalid characters or padding.
 */
export function decodeBase64(input: string): DecodeResult {
  // Strip whitespace/newlines if user accidentally pasted formatted string
  const clean = input.trim().replace(/\s+/g, '');
  if (clean.length === 0) {
    return { success: true, bytes: new Uint8Array(0), text: '', isTextDecodable: true };
  }

  if (clean.length % 4 !== 0) {
    return {
      success: false,
      error: `Invalid Base64 length (${clean.length}). Length must be a multiple of 4 (RFC 4648).`,
    };
  }

  // Count padding
  let padCount = 0;
  if (clean.endsWith('==')) padCount = 2;
  else if (clean.endsWith('=')) padCount = 1;

  // Check for misplaced padding characters
  const padIndex = clean.indexOf('=');
  if (padIndex !== -1 && padIndex < clean.length - padCount) {
    return {
      success: false,
      error: `Malformed padding: '=' character found at position ${padIndex + 1}, but padding must only appear at the very end.`,
    };
  }

  // Check characters
  for (let i = 0; i < clean.length - padCount; i++) {
    const ch = clean[i];
    if (!BASE64_LOOKUP.has(ch)) {
      return {
        success: false,
        error: `Invalid Base64 character '${ch}' at position ${i + 1}. Base64 only allows [A-Za-z0-9+/].`,
      };
    }
  }

  const rawByteCount = (clean.length / 4) * 3 - padCount;
  const bytes = new Uint8Array(rawByteCount);
  let byteIndex = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const c0 = BASE64_LOOKUP.get(clean[i])!;
    const c1 = BASE64_LOOKUP.get(clean[i + 1])!;
    const c2 = clean[i + 2] === '=' ? 0 : BASE64_LOOKUP.get(clean[i + 2])!;
    const c3 = clean[i + 3] === '=' ? 0 : BASE64_LOOKUP.get(clean[i + 3])!;

    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;

    if (byteIndex < rawByteCount) bytes[byteIndex++] = (triplet >> 16) & 0xff;
    if (byteIndex < rawByteCount) bytes[byteIndex++] = (triplet >> 8) & 0xff;
    if (byteIndex < rawByteCount) bytes[byteIndex++] = triplet & 0xff;
  }

  // Try text decoding
  try {
    const text = bytesToText(bytes);
    return { success: true, bytes, text, isTextDecodable: true };
  } catch {
    return { success: true, bytes, text: undefined, isTextDecodable: false };
  }
}

/**
 * Encodes raw bytes to standard RFC 4648 Base32 string.
 * Alphabet: ABCDEFGHIJKLMNOPQRSTUVWXYZ234567
 * Quantum block: 40 bits (5 bytes) -> 8 characters.
 */
export function encodeBase32(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  let result = '';
  const len = bytes.length;

  for (let i = 0; i < len; i += 5) {
    const remaining = len - i;

    // Load up to 5 bytes
    const b0 = bytes[i];
    const b1 = remaining > 1 ? bytes[i + 1] : 0;
    const b2 = remaining > 2 ? bytes[i + 2] : 0;
    const b3 = remaining > 3 ? bytes[i + 3] : 0;
    const b4 = remaining > 4 ? bytes[i + 4] : 0;

    // Split into eight 5-bit indices
    // 0: b0 >> 3 (5 bits)
    // 1: ((b0 & 0x07) << 2) | (b1 >> 6)
    // 2: (b1 >> 1) & 0x1f
    // 3: ((b1 & 0x01) << 4) | (b2 >> 4)
    // 4: ((b2 & 0x0f) << 1) | (b3 >> 7)
    // 5: (b3 >> 2) & 0x1f
    // 6: ((b3 & 0x03) << 3) | (b4 >> 5)
    // 7: b4 & 0x1f

    const c0 = (b0 >> 3) & 0x1f;
    const c1 = ((b0 & 0x07) << 2) | ((b1 >> 6) & 0x03);
    const c2 = (b1 >> 1) & 0x1f;
    const c3 = ((b1 & 0x01) << 4) | ((b2 >> 4) & 0x0f);
    const c4 = ((b2 & 0x0f) << 1) | ((b3 >> 7) & 0x01);
    const c5 = (b3 >> 2) & 0x1f;
    const c6 = ((b3 & 0x03) << 3) | ((b4 >> 5) & 0x07);
    const c7 = b4 & 0x1f;

    result += BASE32_ALPHABET[c0];
    result += BASE32_ALPHABET[c1];

    if (remaining === 1) {
      result += '======';
    } else if (remaining === 2) {
      result += BASE32_ALPHABET[c2];
      result += BASE32_ALPHABET[c3];
      result += '====';
    } else if (remaining === 3) {
      result += BASE32_ALPHABET[c2];
      result += BASE32_ALPHABET[c3];
      result += BASE32_ALPHABET[c4];
      result += '===';
    } else if (remaining === 4) {
      result += BASE32_ALPHABET[c2];
      result += BASE32_ALPHABET[c3];
      result += BASE32_ALPHABET[c4];
      result += BASE32_ALPHABET[c5];
      result += BASE32_ALPHABET[c6];
      result += '=';
    } else {
      result += BASE32_ALPHABET[c2];
      result += BASE32_ALPHABET[c3];
      result += BASE32_ALPHABET[c4];
      result += BASE32_ALPHABET[c5];
      result += BASE32_ALPHABET[c6];
      result += BASE32_ALPHABET[c7];
    }
  }

  return result;
}

/**
 * Decodes standard RFC 4648 Base32 string to Uint8Array.
 * Case-insensitive, validates characters and padding.
 */
export function decodeBase32(input: string): DecodeResult {
  const clean = input.trim().replace(/\s+/g, '').toUpperCase();
  if (clean.length === 0) {
    return { success: true, bytes: new Uint8Array(0), text: '', isTextDecodable: true };
  }

  if (clean.length % 8 !== 0) {
    return {
      success: false,
      error: `Invalid Base32 length (${clean.length}). Standard RFC 4648 Base32 length must be a multiple of 8.`,
    };
  }

  // Count padding '='
  let padCount = 0;
  for (let i = clean.length - 1; i >= 0; i--) {
    if (clean[i] === '=') padCount++;
    else break;
  }

  // Valid RFC 4648 padding counts: 0, 1, 3, 4, 6
  const validPads = [0, 1, 3, 4, 6];
  if (!validPads.includes(padCount)) {
    return {
      success: false,
      error: `Invalid Base32 padding count (${padCount} '=' characters). RFC 4648 only allows 0, 1, 3, 4, or 6 padding characters.`,
    };
  }

  // Ensure no '=' inside the payload
  const padIndex = clean.indexOf('=');
  if (padIndex !== -1 && padIndex < clean.length - padCount) {
    return {
      success: false,
      error: `Malformed padding: '=' found at position ${padIndex + 1}, before the terminal padding block.`,
    };
  }

  // Validate characters
  for (let i = 0; i < clean.length - padCount; i++) {
    const ch = clean[i];
    if (!BASE32_LOOKUP.has(ch)) {
      return {
        success: false,
        error: `Invalid Base32 character '${ch}' at position ${i + 1}. Base32 only allows [A-Z] and [2-7].`,
      };
    }
  }

  // Calculate output byte length based on valid characters
  const effectiveChars = clean.length - padCount;
  // Each 8 chars = 5 bytes
  // Remainder:
  // 2 chars -> 1 byte
  // 4 chars -> 2 bytes
  // 5 chars -> 3 bytes
  // 7 chars -> 4 bytes
  // 8 chars -> 5 bytes
  const fullBlocks = Math.floor(clean.length / 8);
  let totalBytes = (fullBlocks - 1) * 5;
  const lastBlockChars = 8 - padCount;
  if (lastBlockChars === 2) totalBytes += 1;
  else if (lastBlockChars === 4) totalBytes += 2;
  else if (lastBlockChars === 5) totalBytes += 3;
  else if (lastBlockChars === 7) totalBytes += 4;
  else if (lastBlockChars === 8) totalBytes += 5;

  const bytes = new Uint8Array(totalBytes);
  let byteIndex = 0;

  for (let i = 0; i < clean.length; i += 8) {
    const block = clean.slice(i, i + 8);
    const vals = new Array(8).fill(0);
    for (let j = 0; j < 8; j++) {
      if (block[j] !== '=') {
        vals[j] = BASE32_LOOKUP.get(block[j])!;
      }
    }

    // Combine 8 x 5-bit values into 40 bits = 5 bytes
    const b0 = (vals[0] << 3) | (vals[1] >> 2);
    const b1 = ((vals[1] & 0x03) << 6) | (vals[2] << 1) | (vals[3] >> 4);
    const b2 = ((vals[3] & 0x0f) << 4) | (vals[4] >> 1);
    const b3 = ((vals[4] & 0x01) << 7) | (vals[5] << 2) | (vals[6] >> 3);
    const b4 = ((vals[6] & 0x07) << 5) | vals[7];

    if (byteIndex < totalBytes) bytes[byteIndex++] = b0;
    if (byteIndex < totalBytes) bytes[byteIndex++] = b1;
    if (byteIndex < totalBytes) bytes[byteIndex++] = b2;
    if (byteIndex < totalBytes) bytes[byteIndex++] = b3;
    if (byteIndex < totalBytes) bytes[byteIndex++] = b4;
  }

  try {
    const text = bytesToText(bytes);
    return { success: true, bytes, text, isTextDecodable: true };
  } catch {
    return { success: true, bytes, text: undefined, isTextDecodable: false };
  }
}

/**
 * Detailed step model for the Visual Encoding Explorer
 */
export interface VisualGroup {
  groupId: number;
  originalBits: string; // The bits coming from input bytes
  paddedBits: string; // The completed 5 or 6-bit group
  decimalIndex: number;
  character: string;
  isPaddingChar: boolean;
  zeroBitsPadded: number;
  originByteIndices: number[];
}

export interface VisualQuantumBlock {
  blockIndex: number;
  inputBytes: {
    byteIndex: number;
    char: string;
    byteVal: number;
    binary: string;
    hex: string;
  }[];
  allBits: string;
  groups: VisualGroup[];
  paddingCharsCount: number;
}

export interface VisualTransformation {
  type: 'base64' | 'base32';
  inputText: string;
  totalBytes: number;
  groupBitSize: number; // 6 for base64, 5 for base32
  quantumInputBytes: number; // 3 for base64, 5 for base32
  quantumOutputChars: number; // 4 for base64, 8 for base32
  blocks: VisualQuantumBlock[];
  finalEncoded: string;
}

/**
 * Builds the comprehensive step-by-step visual transformation breakdown for Base64 or Base32.
 */
export function buildVisualTransformation(
  inputText: string,
  type: 'base64' | 'base32',
  maxCharsToVisualize = 15
): VisualTransformation {
  const bytes = textToBytes(inputText);
  const groupBitSize = type === 'base64' ? 6 : 5;
  const quantumInputBytes = type === 'base64' ? 3 : 5;
  const quantumOutputChars = type === 'base64' ? 4 : 8;
  const alphabet = type === 'base64' ? BASE64_ALPHABET : BASE32_ALPHABET;

  const blocks: VisualQuantumBlock[] = [];
  const limit = Math.min(bytes.length, maxCharsToVisualize);

  for (let b = 0; b < limit; b += quantumInputBytes) {
    const blockByteSlice = bytes.slice(b, Math.min(limit, b + quantumInputBytes));
    const inputBytesData = Array.from(blockByteSlice).map((val, idx) => {
      const globalIdx = b + idx;
      // Try to get corresponding char
      let charRep = '?';
      try {
        charRep = new TextDecoder().decode(bytes.slice(globalIdx, globalIdx + 1)) || '·';
      } catch {
        charRep = '·';
      }
      return {
        byteIndex: globalIdx,
        char: charRep,
        byteVal: val,
        binary: byteToBinary(val),
        hex: val.toString(16).padStart(2, '0').toUpperCase(),
      };
    });

    // Form concatenated bit stream of this block
    const allBits = inputBytesData.map(d => d.binary).join('');
    const groups: VisualGroup[] = [];

    let bitPointer = 0;
    let groupIndex = 0;

    while (bitPointer < allBits.length) {
      const chunk = allBits.slice(bitPointer, bitPointer + groupBitSize);
      const neededZeros = groupBitSize - chunk.length;
      const paddedBits = chunk.padEnd(groupBitSize, '0');
      const decimalIndex = parseInt(paddedBits, 2);
      const character = alphabet[decimalIndex];

      // Figure out which input bytes this chunk spans
      const startByte = Math.floor(bitPointer / 8);
      const endByte = Math.floor((bitPointer + chunk.length - 1) / 8);
      const originBytes: number[] = [];
      for (let ob = startByte; ob <= endByte; ob++) {
        originBytes.push(b + ob);
      }

      groups.push({
        groupId: groupIndex++,
        originalBits: chunk,
        paddedBits,
        decimalIndex,
        character,
        isPaddingChar: false,
        zeroBitsPadded: neededZeros,
        originByteIndices: originBytes,
      });

      bitPointer += groupBitSize;
    }

    // Now calculate '=' padding characters required for RFC 4648 quantum block
    const remainingInput = blockByteSlice.length;
    let paddingNeeded = 0;

    if (type === 'base64') {
      if (remainingInput === 1) paddingNeeded = 2;
      else if (remainingInput === 2) paddingNeeded = 1;
      else paddingNeeded = 0;
    } else {
      if (remainingInput === 1) paddingNeeded = 6;
      else if (remainingInput === 2) paddingNeeded = 4;
      else if (remainingInput === 3) paddingNeeded = 3;
      else if (remainingInput === 4) paddingNeeded = 1;
      else paddingNeeded = 0;
    }

    for (let p = 0; p < paddingNeeded; p++) {
      groups.push({
        groupId: groupIndex++,
        originalBits: '',
        paddedBits: ''.padStart(groupBitSize, '-'),
        decimalIndex: -1,
        character: '=',
        isPaddingChar: true,
        zeroBitsPadded: 0,
        originByteIndices: [],
      });
    }

    blocks.push({
      blockIndex: Math.floor(b / quantumInputBytes),
      inputBytes: inputBytesData,
      allBits,
      groups,
      paddingCharsCount: paddingNeeded,
    });
  }

  const finalEncoded = type === 'base64' ? encodeBase64(bytes) : encodeBase32(bytes);

  return {
    type,
    inputText,
    totalBytes: bytes.length,
    groupBitSize,
    quantumInputBytes,
    quantumOutputChars,
    blocks,
    finalEncoded,
  };
}

/**
 * Calculate size metrics and overhead for Base64 and Base32.
 */
export function calculateEncodingMetrics(byteCount: number) {
  if (byteCount <= 0) {
    return {
      byteCount: 0,
      base64Length: 0,
      base32Length: 0,
      base64Overhead: 0,
      base32Overhead: 0,
      differenceChars: 0,
    };
  }

  // Base64: 4 * ceil(N / 3)
  const base64Length = 4 * Math.ceil(byteCount / 3);
  // Base32: 8 * ceil(N / 5)
  const base32Length = 8 * Math.ceil(byteCount / 5);

  const base64Overhead = ((base64Length / byteCount) - 1) * 100;
  const base32Overhead = ((base32Length / byteCount) - 1) * 100;
  const differenceChars = base32Length - base64Length;

  return {
    byteCount,
    base64Length,
    base32Length,
    base64Overhead: Number(base64Overhead.toFixed(1)),
    base32Overhead: Number(base32Overhead.toFixed(1)),
    differenceChars,
  };
}

/**
 * Compares two Uint8Arrays byte by byte.
 */
export function verifyBytesMatch(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Downloads a string or blob as a file in the browser.
 */
export function triggerDownload(content: string | Blob, filename: string, mimeType = 'text/plain') {
  const blob = typeof content === 'string' ? new Blob([content], { type: mimeType }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
