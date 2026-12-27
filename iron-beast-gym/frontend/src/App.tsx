import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { Home, QrCode, CreditCard, Tag, Calendar } from 'lucide-react';
import { getStoredUser, logout } from './services/auth';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Login } from './pages/Login';

import { Dashboard } from './pages/owner/Dashboard';
import { Members } from './pages/owner/Members';
import { MemberDetails } from './pages/owner/MemberDetails';
import { Attendance } from './pages/owner/Attendance';
import { QRDisplay } from './pages/owner/QRDisplay';
import { Payments } from './pages/owner/Payments';
import { Dues } from './pages/owner/Dues';
import { Plans } from './pages/owner/Plans';
import { Offers } from './pages/owner/Offers';
import { Campaigns } from './pages/owner/Campaigns';
import { Reports } from './pages/owner/Reports';
import { Settings } from './pages/owner/Settings';

import { MemberHome } from './pages/member/Home';
import { CheckIn } from './pages/member/CheckIn';
import { MemberMembership } from './pages/member/Membership';
import { MemberPayments } from './pages/member/Payments';
import { AttendanceHistory } from './pages/member/AttendanceHistory';
import { MemberOffers } from './pages/member/Offers';

const OwnerShell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const user = getStoredUser();
  if (!user || user.role === 'MEMBER') return <Navigate to="/login" replace />;

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <div className="main-content">
        <Header user={user} title={title} />
        <main className="page-body">{children}</main>
      </div>
    </div>
  );
};

const MemberShell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="mobile-shell">
      <header className="mobile-header">
        <span className="brand-wordmark" style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>
          IRON BEAST
        </span>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{title}</span>
        <button
          className="btn btn-secondary"
          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
          onClick={() => {
            logout();
            window.location.href = '/login';
          }}
        >
          Logout
        </button>
      </header>
      {children}
      <nav className="mobile-bottom-nav">
        <NavLink to="/member/home" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
          <Home size={20} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/member/check-in" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
          <QrCode size={20} />
          <span>Check In</span>
        </NavLink>
        <NavLink to="/member/payments" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
          <CreditCard size={20} />
          <span>Payments</span>
        </NavLink>
        <NavLink to="/member/attendance" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
          <Calendar size={20} />
          <span>History</span>
        </NavLink>
        <NavLink to="/member/offers" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
          <Tag size={20} />
          <span>Offers</span>
        </NavLink>
      </nav>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/owner/dashboard" element={<OwnerShell title="Dashboard"><Dashboard /></OwnerShell>} />
        <Route path="/owner/members" element={<OwnerShell title="Members"><Members /></OwnerShell>} />
        <Route path="/owner/members/:id" element={<OwnerShell title="Member Profile"><MemberDetails /></OwnerShell>} />
        <Route path="/owner/attendance" element={<OwnerShell title="Attendance"><Attendance /></OwnerShell>} />
        <Route path="/owner/attendance-qr" element={<OwnerShell title="Entrance QR"><QRDisplay /></OwnerShell>} />
        <Route path="/owner/payments" element={<OwnerShell title="Payments"><Payments /></OwnerShell>} />
        <Route path="/owner/dues" element={<OwnerShell title="Monthly Dues"><Dues /></OwnerShell>} />
        <Route path="/owner/plans" element={<OwnerShell title="Membership Plans"><Plans /></OwnerShell>} />
        <Route path="/owner/offers" element={<OwnerShell title="Offers"><Offers /></OwnerShell>} />
        <Route path="/owner/campaigns" element={<OwnerShell title="Campaigns"><Campaigns /></OwnerShell>} />
        <Route path="/owner/reports" element={<OwnerShell title="Reports"><Reports /></OwnerShell>} />
        <Route path="/owner/settings" element={<OwnerShell title="Settings"><Settings /></OwnerShell>} />

        <Route path="/member/home" element={<MemberShell title="Home"><MemberHome /></MemberShell>} />
        <Route path="/member/check-in" element={<MemberShell title="Check In"><CheckIn /></MemberShell>} />
        <Route path="/member/membership" element={<MemberShell title="Membership"><MemberMembership /></MemberShell>} />
        <Route path="/member/payments" element={<MemberShell title="Payments"><MemberPayments /></MemberShell>} />
        <Route path="/member/attendance" element={<MemberShell title="Attendance"><AttendanceHistory /></MemberShell>} />
        <Route path="/member/offers" element={<MemberShell title="Offers"><MemberOffers /></MemberShell>} />

        <Route path="*" element={<Navigate to="/owner/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
