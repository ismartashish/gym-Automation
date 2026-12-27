import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Plus, LogOut } from 'lucide-react';
import { logout, UserSession } from '../services/auth';

export const Header: React.FC<{ user: UserSession; title: string }> = ({ user, title }) => {
  const navigate = useNavigate();

  return (
    <header className="top-header">
      <div>
        <h2 style={{ fontSize: '1.45rem', textTransform: 'none', letterSpacing: '-0.01em' }}>
          {title === 'Dashboard' ? "Let's crush your goals today" : title}
        </h2>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          IRON BEAST Fitness &amp; Gym • Contai, West Bengal
        </div>
      </div>

      <div className="header-actions">
        <button className="icon-circle-btn" title="Entrance QR" onClick={() => navigate('/owner/attendance-qr')}>
          <Bell size={17} />
        </button>
        <button className="icon-circle-btn" title="Register Member" onClick={() => navigate('/owner/members')}>
          <Plus size={18} />
        </button>
        <div className="user-pill">
          <div className="user-avatar">IB</div>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{user.role}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{user.phone_e164}</div>
          </div>
        </div>
        <button
          className="icon-circle-btn"
          title="Switch Account / Login"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};
