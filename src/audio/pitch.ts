const MIN_RMS = 0.008;
const YIN_THRESHOLD = 0.12;

export type PitchDetection = {
  frequency: number | null;
  clarity: number;
  rms: number;
};

export function detectPitch(buffer: Float32Array, sampleRate: number): PitchDetection {
  let rms = 0;

  for (let index = 0; index < buffer.length; index += 1) {
    const value = buffer[index];
    rms += value * value;
  }

  rms = Math.sqrt(rms / buffer.length);
  if (rms < MIN_RMS) {
    return { frequency: null, clarity: 0, rms };
  }

  const halfBufferLength = Math.floor(buffer.length / 2);
  const yinBuffer = new Float32Array(halfBufferLength);

  for (let tau = 1; tau < halfBufferLength; tau += 1) {
    let sum = 0;

    for (let index = 0; index < halfBufferLength; index += 1) {
      const delta = buffer[index] - buffer[index + tau];
      sum += delta * delta;
    }

    yinBuffer[tau] = sum;
  }

  yinBuffer[0] = 1;
  let runningSum = 0;

  for (let tau = 1; tau < halfBufferLength; tau += 1) {
    runningSum += yinBuffer[tau];
    yinBuffer[tau] = (yinBuffer[tau] * tau) / Math.max(runningSum, 1e-9);
  }

  let tauEstimate = -1;

  for (let tau = 2; tau < halfBufferLength; tau += 1) {
    if (yinBuffer[tau] < YIN_THRESHOLD) {
      while (tau + 1 < halfBufferLength && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau += 1;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    let bestTau = -1;
    let bestValue = Infinity;

    for (let tau = 2; tau < halfBufferLength; tau += 1) {
      if (yinBuffer[tau] < bestValue) {
        bestValue = yinBuffer[tau];
        bestTau = tau;
      }
    }

    if (bestTau === -1 || bestValue > 0.25) {
      return { frequency: null, clarity: 0, rms };
    }

    tauEstimate = bestTau;
  }

  const previous = yinBuffer[tauEstimate - 1] ?? yinBuffer[tauEstimate];
  const current = yinBuffer[tauEstimate];
  const next = yinBuffer[tauEstimate + 1] ?? yinBuffer[tauEstimate];
  const denominator = previous + next - 2 * current;
  const betterTau =
    denominator === 0 ? tauEstimate : tauEstimate + (previous - next) / (2 * denominator);
  const frequency = sampleRate / betterTau;
  const clarity = 1 - current;

  if (!Number.isFinite(frequency) || frequency <= 0) {
    return { frequency: null, clarity: 0, rms };
  }

  return { frequency, clarity, rms };
}

export function frequencyToCents(frequency: number, targetFrequency: number): number {
  return 1200 * Math.log2(frequency / targetFrequency);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
