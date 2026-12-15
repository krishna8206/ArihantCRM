import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar';
import { Navbar } from '../components/common/Navbar';
import { useNotifications } from '../hooks/useNotifications';
import './MainLayout.css';

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { unreadCount } = useNotifications();

  return (
    <div className="main-layout">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="main-workspace">
        <Navbar unreadCount={unreadCount} />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
