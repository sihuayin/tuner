import { useEffect, useRef } from 'react';

export function useAudioContext() {
  const audioContextRef = useRef<AudioContext | null>(null);

  const getAudioContext = async () => {
    const AudioContextCtor = window.AudioContext || (window as typeof window & {
      webkitAudioContext?: typeof AudioContext;
    }).webkitAudioContext;

    if (!AudioContextCtor) {
      throw new Error('当前浏览器不支持 AudioContext。');
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextCtor();
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    return audioContextRef.current;
  };

  useEffect(
    () => () => {
      void audioContextRef.current?.close();
      audioContextRef.current = null;
    },
    [],
  );

  return { getAudioContext };
}
