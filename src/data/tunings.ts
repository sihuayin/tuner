import type { TuningPreset } from '../types';

export const STANDARD_TUNING: TuningPreset = {
  id: 'standard',
  name: 'Standard (EADGBE)',
  strings: [
    { id: 'e2', label: '6弦', note: 'E2', frequency: 82.41, displayOrder: 0 },
    { id: 'a2', label: '5弦', note: 'A2', frequency: 110.0, displayOrder: 1 },
    { id: 'd3', label: '4弦', note: 'D3', frequency: 146.83, displayOrder: 2 },
    { id: 'g3', label: '3弦', note: 'G3', frequency: 196.0, displayOrder: 3 },
    { id: 'b3', label: '2弦', note: 'B3', frequency: 246.94, displayOrder: 4 },
    { id: 'e4', label: '1弦', note: 'E4', frequency: 329.63, displayOrder: 5 },
  ],
};

export const TUNING_PRESETS: TuningPreset[] = [STANDARD_TUNING];
