import type { TuningPreset, TuningString } from '../types';

type AudioControlsProps = {
  activePreset: TuningPreset;
  browserSupported: boolean;
  error: string | null;
  isListening: boolean;
  permissionState: 'idle' | 'granted' | 'denied' | 'unsupported';
  onPlayReference: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  selectedString: TuningString;
};

export function AudioControls({
  activePreset,
  browserSupported,
  error,
  isListening,
  permissionState,
  onPlayReference,
  onStartListening,
  onStopListening,
  selectedString,
}: AudioControlsProps) {
  const statusTitle = isListening
    ? '麦克风已开启'
    : permissionState === 'denied'
      ? '麦克风权限被拒绝'
      : permissionState === 'unsupported'
        ? '浏览器不支持'
        : '监听未启动';

  const statusMessage = error
    ? error
    : isListening
      ? '拨响当前选中的琴弦，指针会显示它相对标准音的偏移。'
      : permissionState === 'denied'
        ? '请在浏览器地址栏重新允许麦克风权限，然后再次打开监听。'
        : '点击“打开麦克风”后，就能实时观察当前弦的音高变化。';

  return (
    <section className="controls-card">
      <div className="section-heading">
        <p className="eyebrow">Control Deck</p>
        <h2>听音与监听</h2>
      </div>
      <div className="mode-field">
        <label htmlFor="tuning-mode">调弦模式</label>
        <select id="tuning-mode" value={activePreset.id} disabled>
          <option value={activePreset.id}>{activePreset.name}</option>
        </select>
        <p>首版先专注标准调弦，模式结构已经为后续扩展预留。</p>
      </div>
      <div className="controls-grid">
        <button type="button" className="control-button primary" onClick={onPlayReference}>
          听 {selectedString.note} 标准音
        </button>
        {isListening ? (
          <button type="button" className="control-button secondary" onClick={onStopListening}>
            停止监听
          </button>
        ) : (
          <button
            type="button"
            className="control-button secondary"
            onClick={onStartListening}
            disabled={!browserSupported}
          >
            打开麦克风
          </button>
        )}
      </div>
      <div className={`status-panel${error ? ' has-error' : ''}`}>
        <strong>{statusTitle}</strong>
        <p>{statusMessage}</p>
      </div>
    </section>
  );
}
