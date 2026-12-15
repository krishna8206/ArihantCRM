import { NavLink } from 'react-router-dom';
import { Users, Shield } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { MODULES, PERMISSIONS } from '../../config/constants';
import './AdminLayoutTabs.css';

export function AdminLayoutTabs() {
  const { can } = useAuth();
  const canView = can(MODULES.ADMIN, PERMISSIONS.VIEW);

  const tabs = [
    { label: 'Users', path: '/admin/users', icon: Users, show: canView },
    { label: 'Roles & Permissions', path: '/admin/roles', icon: Shield, show: canView },
  ].filter((t) => t.show);

  return (
    <div className="admin-tabs">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              `admin-tab-link ${isActive ? 'admin-tab-active' : ''}`
            }
          >
            <Icon size={16} />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </div>
  );
}
