import { useState } from 'react';
import { AudioControls } from './components/AudioControls';
import { GuitarIllustration } from './components/GuitarIllustration';
import { TuningMeter } from './components/TuningMeter';
import { STANDARD_TUNING } from './data/tunings';
import { useReferenceTone } from './hooks/useReferenceTone';
import { useTuner } from './hooks/useTuner';

export default function App() {
  const [activePreset] = useState(STANDARD_TUNING);
  const [selectedStringId, setSelectedStringId] = useState(STANDARD_TUNING.strings[0].id);
  const selectedString =
    activePreset.strings.find((stringItem) => stringItem.id === selectedStringId) ?? activePreset.strings[0];

  const { playSuccessTone, playTone, stopAll } = useReferenceTone();
  const {
    browserSupported,
    error,
    isListening,
    permissionState,
    snapshot,
    startListening,
    stopListening,
  } = useTuner(selectedString, () => {
    void playSuccessTone();
  });

  const handlePlayReference = () => {
    void playTone(selectedString.frequency);
  };

  const handleSelectString = (stringId: string) => {
    const nextString =
      activePreset.strings.find((stringItem) => stringItem.id === stringId) ?? activePreset.strings[0];
    setSelectedStringId(nextString.id);
    void playTone(nextString.frequency, 1.2);
  };

  const handleStopListening = () => {
    stopListening();
    stopAll();
  };

  return (
    <main className="app-shell">
      <div className="app-background" aria-hidden="true" />
      <header className="hero">
        <p className="hero-kicker">Studio Tuner</p>
        <h1>把琴弦拉回正中央。</h1>
        <p className="hero-copy">
          选中要调的弦，先听标准音，再打开麦克风看偏移指针。指针归中、圆心变绿，并听到一声确认提示，就说明这根弦已经回到标准位。
        </p>
      </header>

      <section className="workspace">
        <GuitarIllustration
          strings={activePreset.strings}
          selectedStringId={selectedStringId}
          onSelectString={handleSelectString}
        />
        <div className="control-column">
          <TuningMeter selectedString={selectedString} snapshot={snapshot} />
          <AudioControls
            activePreset={activePreset}
            browserSupported={browserSupported}
            error={error}
            isListening={isListening}
            permissionState={permissionState}
            onPlayReference={handlePlayReference}
            onStartListening={() => {
              stopAll();
              void startListening();
            }}
            onStopListening={handleStopListening}
            selectedString={selectedString}
          />
        </div>
      </section>
    </main>
  );
}
