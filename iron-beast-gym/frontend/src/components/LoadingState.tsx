import React from 'react';

export const LoadingState: React.FC<{ text?: string }> = ({ text = 'Loading...' }) => (
  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
    {text}
  </div>
);
