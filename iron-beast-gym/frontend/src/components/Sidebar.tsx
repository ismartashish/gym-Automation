import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  QrCode,
  CalendarCheck,
  CreditCard,
  FileWarning,
  Dumbbell,
  Tag,
  BarChart3,
  Settings,
} from 'lucide-react';
import { UserSession } from '../services/auth';

export const Sidebar: React.FC<{ user: UserSession }> = ({ user }) => {
  const isOwner = user.role === 'OWNER';

  const links = [
    { to: '/owner/dashboard', label: 'Dashboard', icon: LayoutGrid, show: true },
    { to: '/owner/members', label: 'Members', icon: Users, show: true },
    { to: '/owner/attendance', label: 'Attendance', icon: CalendarCheck, show: true },
    { to: '/owner/attendance-qr', label: 'Entrance QR', icon: QrCode, show: true },
    { to: '/owner/payments', label: 'Payments', icon: CreditCard, show: true },
    { to: '/owner/dues', label: 'Monthly Dues', icon: FileWarning, show: true },
    { to: '/owner/plans', label: 'Plans', icon: Dumbbell, show: isOwner },
    { to: '/owner/offers', label: 'Offers', icon: Tag, show: isOwner },
    { to: '/owner/reports', label: 'Reports', icon: BarChart3, show: isOwner },
    { to: '/owner/settings', label: 'Settings', icon: Settings, show: isOwner },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>IB</h1>
      </div>
      {links
        .filter((l) => l.show)
        .map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} />
            </NavLink>
          );
        })}
    </aside>
  );
};
