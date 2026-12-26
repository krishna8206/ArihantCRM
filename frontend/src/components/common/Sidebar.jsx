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

export function Sidebar({ collapsed, onToggle, mobileOpen = false, onCloseMobile }) {
  const { can } = useAuth();
  const { config } = useConfig();
  const location = useLocation();

  const visibleItems = NAVIGATION_ITEMS.filter((item) => can(item.module, item.permission));
  const groupedSections = visibleItems.reduce((acc, item) => {
    const groupName = item.group || 'General';
    const last = acc[acc.length - 1];
    if (last && last.group === groupName) {
      last.items.push(item);
    } else {
      acc.push({ group: groupName, items: [item] });
    }
    return acc;
  }, []);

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
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${
          mobileOpen ? 'sidebar-mobile-open' : ''
        }`}
      >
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
        {groupedSections.map((section, idx) => (
          <div key={section.group} className="sidebar-group">
            {!collapsed ? (
              <div className="sidebar-group-label">{section.group}</div>
            ) : (
              idx > 0 && <div className="sidebar-group-divider" />
            )}
            {section.items.map((item) => {
              const Icon = ICON_MAP[item.icon] || LayoutDashboard;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/leads'}
                  onClick={() => onCloseMobile?.()}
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
          </div>
        ))}
      </nav>
    </aside>
    </>
  );
}
