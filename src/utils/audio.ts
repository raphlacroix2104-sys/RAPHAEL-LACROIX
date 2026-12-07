/**
 * Resamples Float32 mono audio to 16kHz using linear interpolation when the
 * browser's AudioContext runs at a different hardware sample rate (e.g. 44.1kHz or 48kHz).
 */
export function downsampleTo16kHz(
  input: Float32Array,
  inputSampleRate: number
): Float32Array {
  const targetRate = 16000;
  if (inputSampleRate === targetRate) {
    return input;
  }

  const ratio = inputSampleRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const exactIndex = i * ratio;
    const lowIndex = Math.floor(exactIndex);
    const highIndex = Math.min(lowIndex + 1, input.length - 1);
    const fraction = exactIndex - lowIndex;
    output[i] = input[lowIndex] * (1 - fraction) + input[highIndex] * fraction;
  }

  return output;
}

/**
 * Encodes Float32 PCM samples (-1.0 to 1.0) into base64 little-endian 16-bit PCM.
 */
export function float32ToBase64Pcm16(samples: Float32Array): string {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, int16, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }

  return btoa(binary);
}

/**
 * Decodes base64 little-endian 16-bit PCM (24kHz) into a Web Audio API AudioBuffer.
 */
export function base64Pcm16ToAudioBuffer(
  ctx: AudioContext,
  base64: string,
  sampleRate = 24000
): AudioBuffer {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const sampleCount = Math.floor(byteLength / 2);
  const audioBuffer = ctx.createBuffer(1, sampleCount, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  const view = new DataView(bytes.buffer);

  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    channelData[i] = int16 / 32768;
  }

  return audioBuffer;
}

/**
 * Computes normalized RMS amplitude (0..1) for real-time acoustic visualization.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSquares += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  return Math.min(1, rms * 3.5);
}
