import { useCallback, useEffect, useRef, useState } from 'react';
import type { DetectionSnapshot, TunerDisplayState, TuningString } from '../types';
import { clamp, detectPitch, frequencyToCents } from '../audio/pitch';

const MAX_DEVIATION_CENTS = 50;
const IN_TUNE_CENTS = 5;
const FAST_SMOOTHING_WINDOW = 5;
const MIN_CLARITY = 0.72;
const MIN_DETECTABLE_FREQUENCY = 60;
const MAX_DETECTABLE_FREQUENCY = 430;
const DISPLAY_ALPHA = 0.42;
const MAX_CENTS_STEP = 16;
const DISPLAY_UPDATE_INTERVAL_MS = 24;
const SIGNAL_HOLD_MS = 220;
const FADE_OUT_MS = 140;
const STABLE_CENTS_SPREAD = 10;
const STABLE_FREQUENCY_FRAMES = 4;

export type PermissionState = 'idle' | 'granted' | 'denied' | 'unsupported';

const IDLE_SNAPSHOT: DetectionSnapshot = {
  frequency: null,
  cents: null,
  visibleCents: null,
  hearSomething: false,
  noteCorrectlyTuned: false,
  state: 'idle',
  signalActive: false,
};

export function useTuner(selectedString: TuningString, onEnterTune: () => void) {
  const [permissionState, setPermissionState] = useState<PermissionState>('idle');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<DetectionSnapshot>(IDLE_SNAPSHOT);
  const [browserSupported, setBrowserSupported] = useState(true);

  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const filterNodesRef = useRef<AudioNode[]>([]);
  const frameRef = useRef<number | null>(null);
  const centsBufferRef = useRef<number[]>([]);
  const stableCentsRef = useRef<number[]>([]);
  const visibleCentsRef = useRef<number | null>(null);
  const lastDisplayUpdateRef = useRef(0);
  const lastValidReadingAtRef = useRef(0);
  const heldSnapshotRef = useRef<DetectionSnapshot>(IDLE_SNAPSHOT);
  const tunedRef = useRef(false);

  const cleanupNodes = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    sourceRef.current?.disconnect();
    analyserRef.current?.disconnect();
    for (const node of filterNodesRef.current) {
      node.disconnect();
    }
    sourceRef.current = null;
    analyserRef.current = null;
    filterNodesRef.current = [];

    for (const track of streamRef.current?.getTracks() ?? []) {
      track.stop();
    }

    streamRef.current = null;
  }, []);

  const stopListening = useCallback(() => {
    cleanupNodes();
    setIsListening(false);
    setSnapshot(IDLE_SNAPSHOT);
    centsBufferRef.current = [];
    stableCentsRef.current = [];
    visibleCentsRef.current = null;
    lastDisplayUpdateRef.current = 0;
    lastValidReadingAtRef.current = 0;
    heldSnapshotRef.current = IDLE_SNAPSHOT;
    tunedRef.current = false;
  }, [cleanupNodes]);

  const classifyState = (cents: number): TunerDisplayState => {
    if (Math.abs(cents) <= IN_TUNE_CENTS) {
      return 'in-tune';
    }

    return cents < 0 ? 'flat' : 'sharp';
  };

  const normalizeFrequencyForString = (frequency: number, targetFrequency: number) => {
    let normalized = frequency;

    while (normalized > targetFrequency * 1.8) {
      normalized /= 2;
    }

    while (normalized < targetFrequency * 0.56) {
      normalized *= 2;
    }

    return normalized;
  };

  const readFrame = useCallback(() => {
    const analyser = analyserRef.current;
    const audioContext = audioContextRef.current;

    if (!analyser || !audioContext) {
      return;
    }

    const sampleBuffer = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(sampleBuffer);
    const now = performance.now();

    const detection = detectPitch(sampleBuffer, audioContext.sampleRate);
    if (
      !detection.frequency ||
      detection.clarity < MIN_CLARITY ||
      detection.frequency < MIN_DETECTABLE_FREQUENCY ||
      detection.frequency > MAX_DETECTABLE_FREQUENCY
    ) {
      const msSinceLastValid = now - lastValidReadingAtRef.current;

      if (heldSnapshotRef.current.signalActive && msSinceLastValid <= SIGNAL_HOLD_MS) {
        setSnapshot(heldSnapshotRef.current);
      } else if (
        heldSnapshotRef.current.signalActive &&
        msSinceLastValid <= SIGNAL_HOLD_MS + FADE_OUT_MS &&
        heldSnapshotRef.current.visibleCents !== null
      ) {
        const fadeProgress = (msSinceLastValid - SIGNAL_HOLD_MS) / FADE_OUT_MS;
        const fadedVisibleCents =
          heldSnapshotRef.current.visibleCents * Math.max(0, 1 - fadeProgress);
        const fadedState =
          Math.abs(fadedVisibleCents) <= IN_TUNE_CENTS ? 'in-tune' : heldSnapshotRef.current.state;

        setSnapshot({
          frequency: heldSnapshotRef.current.frequency,
          cents: heldSnapshotRef.current.cents,
          visibleCents: fadedVisibleCents,
          hearSomething: false,
          noteCorrectlyTuned: Math.abs(fadedVisibleCents) <= IN_TUNE_CENTS,
          state: fadedState,
          signalActive: false,
        });
      } else {
        centsBufferRef.current = [];
        stableCentsRef.current = [];
        visibleCentsRef.current = null;
        tunedRef.current = false;
        heldSnapshotRef.current = IDLE_SNAPSHOT;
        setSnapshot(IDLE_SNAPSHOT);
      }

      frameRef.current = requestAnimationFrame(readFrame);
      return;
    }

    const normalizedFrequency = normalizeFrequencyForString(
      detection.frequency,
      selectedString.frequency,
    );

    const cents = clamp(
      frequencyToCents(normalizedFrequency, selectedString.frequency),
      -MAX_DEVIATION_CENTS,
      MAX_DEVIATION_CENTS,
    );
    stableCentsRef.current.push(cents);
    if (stableCentsRef.current.length > STABLE_FREQUENCY_FRAMES) {
      stableCentsRef.current.shift();
    }

    if (stableCentsRef.current.length < STABLE_FREQUENCY_FRAMES) {
      frameRef.current = requestAnimationFrame(readFrame);
      return;
    }

    const stableSpread =
      Math.max(...stableCentsRef.current) - Math.min(...stableCentsRef.current);

    if (stableSpread > STABLE_CENTS_SPREAD) {
      frameRef.current = requestAnimationFrame(readFrame);
      return;
    }

    centsBufferRef.current.push(cents);
    if (centsBufferRef.current.length > FAST_SMOOTHING_WINDOW) {
      centsBufferRef.current.shift();
    }

    const smoothedCents =
      centsBufferRef.current.reduce((sum, value) => sum + value, 0) / centsBufferRef.current.length;
    const previousVisibleCents = visibleCentsRef.current ?? smoothedCents;
    const interpolatedCents =
      previousVisibleCents + (smoothedCents - previousVisibleCents) * DISPLAY_ALPHA;
    const maxRise = previousVisibleCents + MAX_CENTS_STEP;
    const maxDrop = previousVisibleCents - MAX_CENTS_STEP;
    const visibleCents = clamp(interpolatedCents, maxDrop, maxRise);

    if (now - lastDisplayUpdateRef.current < DISPLAY_UPDATE_INTERVAL_MS) {
      frameRef.current = requestAnimationFrame(readFrame);
      return;
    }

    lastDisplayUpdateRef.current = now;
    visibleCentsRef.current = visibleCents;
    lastValidReadingAtRef.current = now;

    const state = classifyState(smoothedCents);
    const isTuned = state === 'in-tune';

    if (isTuned && !tunedRef.current) {
      tunedRef.current = true;
      onEnterTune();
    } else if (!isTuned) {
      tunedRef.current = false;
    }

    const nextSnapshot: DetectionSnapshot = {
      frequency: normalizedFrequency,
      cents: smoothedCents,
      visibleCents,
      hearSomething: true,
      noteCorrectlyTuned: isTuned,
      state,
      signalActive: true,
    };

    heldSnapshotRef.current = nextSnapshot;
    setSnapshot(nextSnapshot);

    frameRef.current = requestAnimationFrame(readFrame);
  }, [onEnterTune, selectedString.frequency]);

  const startListening = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setBrowserSupported(false);
      setPermissionState('unsupported');
      setError('当前浏览器不支持麦克风输入，请换用新版 Chrome、Safari 或 Edge。');
      return;
    }

    try {
      setError(null);
      const AudioContextCtor = window.AudioContext || (window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;

      if (!AudioContextCtor) {
        setBrowserSupported(false);
        setError('当前浏览器不支持 AudioContext。');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      cleanupNodes();
      const context = audioContextRef.current ?? new AudioContextCtor();
      audioContextRef.current = context;
      if (context.state === 'suspended') {
        await context.resume();
      }

      const analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.68;
      analyser.minDecibels = -85;
      analyser.maxDecibels = -15;

      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 55;
      highpass.Q.value = 0.7;

      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1200;
      lowpass.Q.value = 0.7;

      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -28;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.08;

      const source = context.createMediaStreamSource(stream);
      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(compressor);
      compressor.connect(analyser);

      analyserRef.current = analyser;
      sourceRef.current = source;
      streamRef.current = stream;
      filterNodesRef.current = [highpass, lowpass, compressor];
      centsBufferRef.current = [];
      stableCentsRef.current = [];
      visibleCentsRef.current = null;
      lastDisplayUpdateRef.current = 0;
      lastValidReadingAtRef.current = 0;
      heldSnapshotRef.current = IDLE_SNAPSHOT;
      tunedRef.current = false;

      setPermissionState('granted');
      setBrowserSupported(true);
      setIsListening(true);
      frameRef.current = requestAnimationFrame(readFrame);
    } catch (caughtError) {
      setPermissionState('denied');
      setIsListening(false);
      setError(
        caughtError instanceof Error
          ? `麦克风不可用：${caughtError.message}`
          : '麦克风不可用，请检查浏览器权限设置。',
      );
    }
  }, [cleanupNodes, readFrame]);

  useEffect(() => {
    tunedRef.current = false;
    centsBufferRef.current = [];
    stableCentsRef.current = [];
    visibleCentsRef.current = null;
    lastDisplayUpdateRef.current = 0;
    lastValidReadingAtRef.current = 0;
    heldSnapshotRef.current = IDLE_SNAPSHOT;
    setSnapshot(IDLE_SNAPSHOT);
  }, [selectedString.id]);

  useEffect(() => stopListening, [stopListening]);

  return {
    browserSupported,
    error,
    isListening,
    permissionState,
    snapshot,
    startListening,
    stopListening,
  };
}
