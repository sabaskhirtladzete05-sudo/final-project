import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import heroAthlete from '../assets/hero-athlete.jpg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import { ErrorBanner } from '../components/StateViews';
import { DAYS, ENVIRONMENTS, EXPERIENCE_LEVELS, GOALS } from '../utils/constants';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    goal: 'consistency',
    experienceLevel: 'beginner',
    environment: 'home',
    sessionDurationMin: 35,
    availableDays: ['mon', 'wed', 'fri'],
    language: 'en',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const toggleDay = (dayKey) => {
    setForm((prev) => {
      const exists = prev.availableDays.includes(dayKey);
      if (exists && prev.availableDays.length === 1) return prev;
      return {
        ...prev,
        availableDays: exists
          ? prev.availableDays.filter((d) => d !== dayKey)
          : [...prev.availableDays, dayKey],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        profile: {
          goal: form.goal,
          experienceLevel: form.experienceLevel,
          environment: form.environment,
          sessionDurationMin: Number(form.sessionDurationMin),
          availableDays: form.availableDays,
          equipment: form.environment === 'gym' ? ['barbell', 'dumbbells', 'cables'] : ['bodyweight', 'dumbbells'],
          language: form.language,
        },
      });
      toast.success('Account created. Ready to generate your first plan.');
      navigate('/plan', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <img src={heroAthlete} alt="Athlete training setup in dark gym" />
        <div className="auth-visual-scrim" aria-hidden="true" />
        <div className="auth-visual-copy">
          <span className="eyebrow">Onboarding</span>
          <h1 className="display-lg" style={{ marginTop: 10 }}>
            Start With Real Constraints.
          </h1>
          <p className="muted" style={{ marginTop: 14 }}>
            Your plan starts from the days you can actually train, your real equipment, and your
            time limit.
          </p>
        </div>
      </div>

      <section className="auth-form-pane">
        <div className="auth-box stack" style={{ maxWidth: 520 }}>
          <div>
            <span className="eyebrow">Create Account</span>
            <h2 className="display-lg" style={{ marginTop: 8 }}>
              Join FitPulse AI
            </h2>
          </div>

          <ErrorBanner message={error} />

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="field full">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="Nino Beridze"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                className="input"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-goal">Primary Goal</label>
              <select
                id="reg-goal"
                className="select"
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value })}
              >
                {GOALS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="reg-exp">Experience</label>
              <select
                id="reg-exp"
                className="select"
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="reg-env">Environment</label>
              <select
                id="reg-env"
                className="select"
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env.value} value={env.value}>
                    {env.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="reg-dur">Session Duration (min)</label>
              <input
                id="reg-dur"
                type="number"
                min="10"
                max="180"
                className="input"
                value={form.sessionDurationMin}
                onChange={(e) => setForm({ ...form, sessionDurationMin: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>Available Days</label>
              <div className="chip-group">
                {DAYS.map((day) => (
                  <button
                    key={day.key}
                    type="button"
                    className={`chip ${form.availableDays.includes(day.key) ? 'selected' : ''}`}
                    onClick={() => toggleDay(day.key)}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field full">
              <label>AI Coaching Output Language</label>
              <div className="chip-group">
                <button
                  type="button"
                  className={`chip ${form.language === 'en' ? 'selected-violet' : ''}`}
                  onClick={() => setForm({ ...form, language: 'en' })}
                >
                  English
                </button>
                <button
                  type="button"
                  className={`chip ${form.language === 'ka' ? 'selected-violet' : ''}`}
                  onClick={() => setForm({ ...form, language: 'ka' })}
                >
                  Georgian (KA)
                </button>
              </div>
            </div>

            <div className="field full" style={{ marginTop: 6 }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </form>

          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#f26430', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
