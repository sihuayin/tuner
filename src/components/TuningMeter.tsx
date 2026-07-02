import type { DetectionSnapshot, TuningString } from '../types';

type TuningMeterProps = {
  selectedString: TuningString;
  snapshot: DetectionSnapshot;
};

function getStatusCopy(snapshot: DetectionSnapshot) {
  if (!snapshot.hearSomething || snapshot.visibleCents === null) {
    return {
      title: '等待拨弦',
      detail: '打开麦克风后，拨响当前选中的琴弦。',
    };
  }

  if (snapshot.noteCorrectlyTuned) {
    return {
      title: '已调准',
      detail: '指针回中，保持这个张力就好。',
    };
  }

  if (snapshot.state === 'flat') {
    return {
      title: '偏低',
      detail: '顺时针微调旋钮，把音高往上带一点。',
    };
  }

  return {
    title: '偏高',
    detail: '逆时针轻退一点，让音高回到标准位。',
  };
}

export function TuningMeter({ selectedString, snapshot }: TuningMeterProps) {
  const { title, detail } = getStatusCopy(snapshot);
  const meterState = !snapshot.hearSomething || snapshot.visibleCents === null ? 'idle' : snapshot.state;
  const rotation = snapshot.visibleCents === null ? 0 : (snapshot.visibleCents / 100) * 120;
  const frequencyText =
    snapshot.frequency === null ? '--' : `${snapshot.frequency.toFixed(2)} Hz`;
  const centsText =
    snapshot.cents === null ? '--' : `${snapshot.cents > 0 ? '+' : ''}${snapshot.cents.toFixed(1)} cents`;

  return (
    <section className="meter-card">
      <div className="section-heading">
        <p className="eyebrow">Pitch Center</p>
        <h2>{selectedString.label} · {selectedString.note}</h2>
      </div>
      <div className={`meter-shell is-${meterState}`}>
        <div className="meter-arc" aria-hidden="true">
          {Array.from({ length: 15 }).map((_, index) => {
            const angle = -72 + index * 10.285;
            const active =
              snapshot.visibleCents !== null &&
              Math.abs(snapshot.visibleCents) >= Math.abs((angle / 72) * 50) - 2 &&
              !snapshot.noteCorrectlyTuned;
            return (
              <span
                key={angle}
                className={`meter-tick${active ? ' is-active' : ''}`}
                style={{ transform: `translateX(-50%) rotate(${angle}deg)` }}
              />
            );
          })}
          <div
            className="meter-needle"
            style={{ transform: `translateX(-50%) rotate(${rotation}deg)` }}
          />
          <div className="meter-core">
            <span className="meter-state">{title}</span>
            <strong>{selectedString.note}</strong>
          </div>
        </div>
        <div className="meter-readout">
          <p>{detail}</p>
          <dl>
            <div>
              <dt>当前频率</dt>
              <dd>{frequencyText}</dd>
            </div>
            <div>
              <dt>偏移</dt>
              <dd>{centsText}</dd>
            </div>
            <div>
              <dt>标准音</dt>
              <dd>{selectedString.frequency.toFixed(2)} Hz</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
