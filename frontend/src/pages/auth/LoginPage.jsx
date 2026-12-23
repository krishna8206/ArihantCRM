import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './LoginPage.css';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (!err.response) {
        setError('Unable to reach server. Please ensure the backend is running.');
      } else {
        setError(err.response?.data?.message || 'Login failed. Please verify your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      {error && <div className="login-glass-error">{error}</div>}

      <div className="login-field">
        <label className="login-label" htmlFor="email">
          Work Email
        </label>
        <div className="login-input-wrap">
          <Mail size={16} className="login-input-icon" />
          <input
            id="email"
            type="email"
            className="login-glass-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@arihantcrm.com"
            required
          />
        </div>
      </div>

      <div className="login-field">
        <label className="login-label" htmlFor="password">
          Password
        </label>
        <div className="login-input-wrap">
          <Lock size={16} className="login-input-icon" />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            className="login-glass-input login-input-with-toggle"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
          <button
            type="button"
            className="login-eye-btn"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button type="submit" className="login-glass-submit" disabled={submitting}>
        <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        {!submitting && <ArrowRight size={16} />}
      </button>

      <div className="login-security-pill">
        <ShieldCheck size={14} />
        <span>Role-Based Access • Arihant Engineering Works</span>
      </div>
    </form>
  );
}
