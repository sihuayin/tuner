import { useRef } from 'react';
import { useAudioContext } from './useAudioContext';

export function useReferenceTone() {
  const { getAudioContext } = useAudioContext();
  const activeNodesRef = useRef<{ oscillator: OscillatorNode; gain: GainNode }[]>([]);

  const stopAll = () => {
    for (const node of activeNodesRef.current) {
      try {
        node.gain.gain.cancelScheduledValues(0);
        node.gain.gain.setValueAtTime(node.gain.gain.value, node.oscillator.context.currentTime);
        node.gain.gain.linearRampToValueAtTime(0.0001, node.oscillator.context.currentTime + 0.08);
        node.oscillator.stop(node.oscillator.context.currentTime + 0.1);
      } catch {
        // Oscillator may already be stopped if the user quickly retriggers playback.
      }
    }

    activeNodesRef.current = [];
  };

  const playTone = async (frequency: number, duration = 1.8) => {
    const context = await getAudioContext();
    stopAll();

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const harmonic = context.createOscillator();
    const harmonicGain = context.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    harmonic.type = 'sine';
    harmonic.frequency.value = frequency * 2;

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, context.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);

    harmonicGain.gain.setValueAtTime(0.0001, context.currentTime);
    harmonicGain.gain.linearRampToValueAtTime(0.07, context.currentTime + 0.04);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);

    oscillator.connect(gain).connect(context.destination);
    harmonic.connect(harmonicGain).connect(context.destination);

    oscillator.start();
    harmonic.start();
    oscillator.stop(context.currentTime + duration + 0.05);
    harmonic.stop(context.currentTime + duration + 0.05);

    activeNodesRef.current = [
      { oscillator, gain },
      { oscillator: harmonic, gain: harmonicGain },
    ];
  };

  const playSuccessTone = async () => {
    const context = await getAudioContext();

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(660, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.18);

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.28);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.3);
  };

  return { playTone, playSuccessTone, stopAll };
}
