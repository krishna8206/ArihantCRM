import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GitBranch,
  CalendarClock,
  Contact,
  Package,
  Factory,
  BookOpen,
  BarChart3,
  Bell,
  ShieldCheck,
  Settings,
  History,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { NAVIGATION_ITEMS } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useConfig } from '../../hooks/useConfig';
import arihantLogo from '../../assets/arihant-logo.png';
import './Sidebar.css';

const ICON_MAP = {
  LayoutDashboard,
  Users,
  GitBranch,
  CalendarClock,
  Contact,
  Package,
  Factory,
  BookOpen,
  BarChart3,
  Bell,
  ShieldCheck,
  Settings,
  History,
};

export function Sidebar({ collapsed, onToggle }) {
  const { can } = useAuth();
  const { config } = useConfig();
  const location = useLocation();

  const visibleItems = NAVIGATION_ITEMS.filter((item) => can(item.module, item.permission));

  function checkActive(itemPath, isActive) {
    if (
      itemPath === '/admin/users' &&
      (location.pathname === '/admin/users' || location.pathname === '/admin/roles')
    ) {
      return true;
    }
    if (
      itemPath === '/leads' &&
      location.pathname.startsWith('/leads/') &&
      location.pathname !== '/leads/pipeline'
    ) {
      return true;
    }
    if (itemPath === '/orders' && location.pathname.startsWith('/orders/')) {
      return true;
    }
    if (itemPath === '/ledger' && location.pathname.startsWith('/ledger/')) {
      return true;
    }
    return isActive;
  }

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-logo-wrap">
          <img src={arihantLogo} alt="Arihant Logo" className="sidebar-logo-img" />
        </div>
        {!collapsed && (
          <div className="sidebar-brand-text">
            <strong>{config.companyName}</strong>
          </div>
        )}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => {
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/leads'}
              className={({ isActive }) =>
                `sidebar-link ${checkActive(item.path, isActive) ? 'sidebar-link-active' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon size={18} className="sidebar-link-icon" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
