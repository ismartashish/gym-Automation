import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<any[]>([]);
  const [savedKey, setSavedKey] = useState('');

  useEffect(() => {
    apiFetch<{ settings: any[] }>('/admin/settings').then((r) => setSettings(r.settings)).catch(console.error);
  }, []);

  const handleSave = async (key: string, value: string) => {
    await apiFetch('/admin/settings', { method: 'PUT', body: JSON.stringify({ key, value }) });
    setSavedKey(key);
    setTimeout(() => setSavedKey(''), 2000);
  };

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>Gym &amp; System Settings</h3>
        {savedKey && (
          <span style={{ fontSize: '0.82rem', color: 'var(--success)' }}>Saved {savedKey}</span>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '16px' }}>
        {settings.map((s) => (
          <div
            key={s.key}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              alignItems: 'center',
              padding: '12px 14px',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.key}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.description}</div>
            </div>
            <input
              className="input"
              defaultValue={s.value}
              onBlur={(e) => handleSave(s.key, e.target.value)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
