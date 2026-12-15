import { Outlet } from 'react-router-dom';
import arihantLogo from '../assets/arihant-logo.png';
import './AuthLayout.css';

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-bg-layer" aria-hidden="true">
        <div className="auth-aurora auth-aurora-1" />
        <div className="auth-aurora auth-aurora-2" />
        <div className="auth-aurora auth-aurora-3" />
        <div className="auth-dot-grid" />
        <div className="auth-ring auth-ring-outer" />
        <div className="auth-ring auth-ring-inner" />
      </div>

      <div className="auth-crystal-card">
        <div className="auth-brand-block">
          <img
            src={arihantLogo}
            alt="Arihant Engineering Works"
            className="auth-transparent-logo"
          />
          <div className="auth-divider" />
          <h1 className="auth-heading">Welcome to ArihantCRM</h1>
          <p className="auth-subheading">
            Unified Lead, Order &amp; Ledger Management Suite
          </p>
        </div>

        <Outlet />
      </div>
    </div>
  );
}
