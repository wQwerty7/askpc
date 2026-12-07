import { useEffect, useState } from 'react';
import { Dropdown } from '../components/Dropdown';
import { Toggle } from '../components/Toggle';
import { aiKeySaved, saveAiKey } from '../lib/api';
import type { AppSettings } from '../types/search';

interface SettingsViewProps {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onToast: (message: string) => void;
}

export function SettingsView({ settings, onChange, onToast }: SettingsViewProps) {
  const [recording, setRecording] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);

  useEffect(() => {
    aiKeySaved()?.then(setKeySaved).catch(() => undefined);
  }, []);

  const update = (patch: Partial<AppSettings>) => onChange({ ...settings, ...patch });

  function recordHotkey(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!recording) return;
    event.preventDefault();
    if (event.key === 'Escape') return setRecording(false);
    const parts = [
      event.ctrlKey ? 'Ctrl' : '',
      event.altKey ? 'Alt' : '',
      event.shiftKey ? 'Shift' : '',
      event.key.length === 1 ? event.key.toUpperCase() : event.key,
    ].filter(Boolean);
    if (parts.length > 1) {
      update({ hotkey: parts.join(' + ') });
      setRecording(false);
      onToast('Shortcut saved');
    }
  }

  const rows: Array<[string, string, boolean, (value: boolean) => void]> = [
    ['Start with Windows', 'Keep the index fresh after sign-in.', settings.start_with_windows, (v) => update({ start_with_windows: v })],
    ['Pause on battery', 'Stop scanning when the laptop is unplugged.', settings.pause_on_battery, (v) => update({ pause_on_battery: v })],
    ['Pause while gaming', 'Stop scanning when a full-screen game is running.', settings.pause_while_gaming, (v) => update({ pause_while_gaming: v })],
    ['Reduced motion', 'Turn off menu animation.', settings.reduced_motion, (v) => update({ reduced_motion: v })],
  ];

  return (
    <main className="page-column">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Changes save automatically on this computer.</p>
        </div>
      </header>

      <section className="panel settings-panel">
        <div className="setting-row">
          <span><strong>Quick search shortcut</strong><small>Open search from any app.</small></span>
          <button className={recording ? 'hotkey-button recording' : 'hotkey-button'} type="button" onClick={() => setRecording(true)} onKeyDown={recordHotkey}>
            {recording ? 'Press keys…' : settings.hotkey}
          </button>
        </div>
        {rows.map(([title, hint, value, setter]) => (
          <div className="setting-row" key={title}>
            <span><strong>{title}</strong><small>{hint}</small></span>
            <Toggle checked={value} label={title} onChange={setter} />
          </div>
        ))}
        <div className="setting-row">
          <span><strong>Scan speed</strong><small>Slow is best for older computers.</small></span>
          <Dropdown
            label="Scan speed"
            value={settings.scan_speed}
            onChange={(scan_speed) => update({ scan_speed })}
            options={[
              { id: 'slow', label: 'Slow', hint: 'Low CPU use' },
              { id: 'balanced', label: 'Balanced', hint: 'Faster first scan' },
              { id: 'fast', label: 'Fast', hint: 'Uses more CPU' },
            ]}
          />
        </div>
        <div className="setting-row">
          <span><strong>Index size limit</strong><small>Oldest extracted text is trimmed first.</small></span>
          <Dropdown
            label="Index size limit"
            value={settings.index_limit}
            onChange={(index_limit) => update({ index_limit })}
            options={[
              { id: '1gb', label: '1 GB' },
              { id: '2gb', label: '2 GB', hint: 'Recommended' },
              { id: '5gb', label: '5 GB' },
              { id: 'none', label: 'No limit' },
            ]}
          />
        </div>
      </section>

      <section className="panel settings-panel">
        <div className="setting-row">
          <span>
            <strong>AI answers</strong>
            <small>Off by default. Search works offline without AI.</small>
          </span>
          <Toggle
            checked={settings.ai_enabled}
            label="AI answers"
            onChange={(ai_enabled) => update({ ai_enabled })}
          />
        </div>
        {settings.ai_enabled && (
          <>
            <div className="setting-row">
              <span><strong>AI provider</strong><small>Your key stays on this computer.</small></span>
              <Dropdown
                label="AI provider"
                value={settings.ai_provider || 'openai'}
                onChange={(ai_provider) => update({ ai_provider })}
                options={[
                  { id: 'openai', label: 'OpenAI' },
                  { id: 'anthropic', label: 'Anthropic' },
                  { id: 'google', label: 'Google' },
                  { id: 'xai', label: 'xAI' },
                ]}
              />
            </div>
            <div className="setting-row ai-key-row">
              <span>
                <strong>API key</strong>
                <small>{keySaved ? 'A key is saved. Paste a new one to replace it.' : 'Paste your own API key to enable AI answers.'}</small>
              </span>
              <span className="ai-key-controls">
                <input
                  aria-label="API key"
                  autoComplete="off"
                  placeholder="Paste API key"
                  type="password"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                />
                <button
                  className="primary-action"
                  type="button"
                  disabled={!apiKey.trim()}
                  onClick={async () => {
                    await saveAiKey(apiKey).catch(() => undefined);
                    setApiKey('');
                    setKeySaved(true);
                    if (!settings.ai_provider) update({ ai_provider: 'openai' });
                    onToast('API key saved on this computer');
                  }}
                >
                  Save key
                </button>
              </span>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
