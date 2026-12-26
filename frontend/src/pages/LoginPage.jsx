import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import heroAthlete from '../assets/hero-athlete.jpg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import { ErrorBanner } from '../components/StateViews';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Signed in successfully.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <img src={heroAthlete} alt="Dark industrial gym training portrait" />
        <div className="auth-visual-scrim" aria-hidden="true" />
        <div className="auth-visual-copy">
          <span className="eyebrow">Member Access</span>
          <h1 className="display-lg" style={{ marginTop: 10 }}>
            Back To The Plan.
          </h1>
          <p className="muted" style={{ marginTop: 14 }}>
            Pick up where your week left off. Log a session in seconds or rebalance your remaining
            days when recovery drops.
          </p>
        </div>
      </div>

      <section className="auth-form-pane">
        <div className="auth-box stack">
          <div>
            <span className="eyebrow">Sign In</span>
            <h2 className="display-lg" style={{ marginTop: 8 }}>
              Welcome Back
            </h2>
          </div>

          <ErrorBanner message={error} />

          <form onSubmit={handleSubmit} className="stack" noValidate>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            New to FitPulse AI?{' '}
            <Link to="/register" style={{ color: '#f26430', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
