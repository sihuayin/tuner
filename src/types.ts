export type TuningString = {
  id: string;
  label: string;
  note: string;
  frequency: number;
  displayOrder: number;
};

export type TuningPreset = {
  id: string;
  name: string;
  strings: TuningString[];
};

export type TunerDisplayState = 'idle' | 'flat' | 'sharp' | 'in-tune';

export type DetectionSnapshot = {
  frequency: number | null;
  cents: number | null;
  visibleCents: number | null;
  hearSomething: boolean;
  noteCorrectlyTuned: boolean;
  state: TunerDisplayState;
  signalActive: boolean;
};
