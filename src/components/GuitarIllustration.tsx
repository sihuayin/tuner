import type { TuningString } from '../types';

type GuitarIllustrationProps = {
  strings: TuningString[];
  selectedStringId: string;
  onSelectString: (stringId: string) => void;
};

const STRING_POSITIONS = [100, 126, 152, 178, 204, 230];
const PEG_POSITIONS = [86, 114, 142, 170, 198, 226];
const FRET_POSITIONS = [320, 410, 490, 562];

export function GuitarIllustration({
  strings,
  selectedStringId,
  onSelectString,
}: GuitarIllustrationProps) {
  return (
    <section className="guitar-card" aria-label="吉他示意图">
      <div className="section-heading">
        <p className="eyebrow">Instrument View</p>
        <h2>低把位与琴头</h2>
      </div>
      <div className="guitar-stage">
        <svg
          className="guitar-illustration"
          viewBox="0 0 900 330"
          role="img"
          aria-label="可选择弦的吉他琴头与低把位示意图"
        >
          <defs>
            <linearGradient id="woodGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#171314" />
              <stop offset="40%" stopColor="#2a2123" />
              <stop offset="100%" stopColor="#433133" />
            </linearGradient>
            <linearGradient id="neckGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7d6656" />
              <stop offset="100%" stopColor="#b19172" />
            </linearGradient>
          </defs>

          <rect x="148" y="68" width="612" height="190" rx="22" fill="url(#neckGradient)" />
          <rect x="0" y="36" width="188" height="258" rx="70" fill="url(#woodGradient)" />
          <rect x="168" y="88" width="550" height="150" rx="16" fill="#1a1414" opacity="0.7" />
          <rect x="188" y="88" width="16" height="150" rx="8" fill="#cfb67d" />

          {FRET_POSITIONS.map((x) => (
            <line
              key={x}
              x1={x}
              y1={82}
              x2={x}
              y2={244}
              stroke="#e8d8b3"
              strokeWidth="8"
              opacity="0.95"
            />
          ))}

          <circle cx="452" cy="165" r="8" fill="#e2c882" opacity="0.7" />
          <circle cx="610" cy="165" r="8" fill="#e2c882" opacity="0.7" />

          {strings.map((stringItem, index) => {
            const y = STRING_POSITIONS[index];
            const isSelected = stringItem.id === selectedStringId;

            return (
              <g key={stringItem.id}>
                <line
                  x1="84"
                  y1={PEG_POSITIONS[index]}
                  x2="760"
                  y2={y}
                  stroke={isSelected ? '#ff6b57' : '#d7d2c8'}
                  strokeWidth={index < 2 ? 2.8 : index < 4 ? 2.2 : 1.8}
                  strokeLinecap="round"
                  opacity={isSelected ? 1 : 0.86}
                />
                <g transform={`translate(82 ${PEG_POSITIONS[index]})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="14"
                    fill={isSelected ? '#f4ede3' : '#beb5ab'}
                    stroke={isSelected ? '#ff6b57' : '#4a3f3a'}
                    strokeWidth="4"
                  />
                  <circle cx="0" cy="0" r="4" fill="#4b3b39" />
                </g>
                <g transform={`translate(28 ${PEG_POSITIONS[index] + 3})`}>
                  <text
                    className={`string-marker${isSelected ? ' is-selected' : ''}`}
                    aria-hidden="true"
                  >
                    {stringItem.note}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="string-chip-row" role="tablist" aria-label="选择目标弦">
        {strings.map((stringItem) => {
          const selected = stringItem.id === selectedStringId;
          return (
            <button
              key={stringItem.id}
              type="button"
              className={`string-chip${selected ? ' is-selected' : ''}`}
              onClick={() => onSelectString(stringItem.id)}
              role="tab"
              aria-selected={selected}
            >
              <span>{stringItem.label}</span>
              <strong>{stringItem.note}</strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}
