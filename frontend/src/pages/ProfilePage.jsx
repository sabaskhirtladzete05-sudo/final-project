import { useState } from 'react';
import { api, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner } from '../components/StateViews';
import {
  DAYS,
  ENVIRONMENTS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  GOALS,
  MOBILITY_OPTIONS,
  humanizeLabel,
} from '../utils/constants';

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    goal: user?.profile?.goal || 'consistency',
    experienceLevel: user?.profile?.experienceLevel || 'beginner',
    environment: user?.profile?.environment || 'home',
    equipment: user?.profile?.equipment || ['bodyweight'],
    availableDays: user?.profile?.availableDays || ['mon', 'wed', 'fri'],
    sessionDurationMin: user?.profile?.sessionDurationMin || 35,
    baselineRecovery: user?.profile?.baselineRecovery || 7,
    mobilityFocus: user?.profile?.mobilityFocus || [],
    injuriesOrLimitations: user?.profile?.injuriesOrLimitations || '',
    language: user?.profile?.language || 'ka',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleItem = (field, value, minOne = false) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      if (exists && minOne && prev[field].length === 1) return prev;
      return {
        ...prev,
        [field]: exists ? prev[field].filter((v) => v !== value) : [...prev[field], value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/profile', {
        ...form,
        name: form.name.trim(),
        sessionDurationMin: Number(form.sessionDurationMin),
        baselineRecovery: Number(form.baselineRecovery),
        injuriesOrLimitations: form.injuriesOrLimitations.trim(),
      });
      updateUser(data.data.user);
      toast.success('Constraints saved. Future plans will adapt to these settings.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page">
      <div className="container stack" style={{ gap: 24, maxWidth: 920 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="eyebrow">Constraints & Preferences</span>
            <h1 className="display-lg" style={{ marginTop: 8 }}>
              Athlete Profile
            </h1>
          </div>
        </div>

        <ErrorBanner message={error} />

        <form onSubmit={handleSubmit} className="card stack" style={{ gap: 22 }}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="prof-name">Name</label>
              <input
                id="prof-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="prof-email">Email (Read-Only)</label>
              <input id="prof-email" className="input" value={user?.email || ''} disabled />
            </div>

            <div className="field">
              <label htmlFor="prof-goal">Goal</label>
              <select
                id="prof-goal"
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
              <label htmlFor="prof-exp">Experience Level</label>
              <select
                id="prof-exp"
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
              <label htmlFor="prof-env">Training Environment</label>
              <select
                id="prof-env"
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
              <label htmlFor="prof-dur">Session Duration Limit (min)</label>
              <input
                id="prof-dur"
                type="number"
                min="10"
                max="180"
                className="input"
                value={form.sessionDurationMin}
                onChange={(e) => setForm({ ...form, sessionDurationMin: e.target.value })}
              />
            </div>

            <div className="field full">
              <label htmlFor="prof-recovery">Baseline Recovery Capacity (1-10)</label>
              <div className="slider-row">
                <input
                  id="prof-recovery"
                  type="range"
                  min="1"
                  max="10"
                  className="slider"
                  value={form.baselineRecovery}
                  onChange={(e) => setForm({ ...form, baselineRecovery: e.target.value })}
                />
                <span className="slider-score">{form.baselineRecovery}</span>
              </div>
            </div>
          </div>

          <div className="field">
            <label>Available Training Days</label>
            <div className="chip-group">
              {DAYS.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  className={`chip ${form.availableDays.includes(day.key) ? 'selected' : ''}`}
                  onClick={() => toggleItem('availableDays', day.key, true)}
                >
                  {day.full}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Available Equipment</label>
            <div className="chip-group">
              {EQUIPMENT_OPTIONS.map((eq) => (
                <button
                  key={eq.value}
                  type="button"
                  className={`chip ${form.equipment.includes(eq.value) ? 'selected' : ''}`}
                  onClick={() => toggleItem('equipment', eq.value)}
                >
                  {eq.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Mobility Focus Areas</label>
            <div className="chip-group">
              {MOBILITY_OPTIONS.map((area) => (
                <button
                  key={area}
                  type="button"
                  className={`chip ${form.mobilityFocus.includes(area) ? 'selected-violet' : ''}`}
                  onClick={() => toggleItem('mobilityFocus', area)}
                >
                  {humanizeLabel(area)}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>AI Output Language</label>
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

          <div className="field">
            <label htmlFor="prof-inj">Injuries Or Limitations</label>
            <textarea
              id="prof-inj"
              className="textarea"
              placeholder="Optional: e.g., avoid deep overhead pressing with left shoulder..."
              value={form.injuriesOrLimitations}
              onChange={(e) => setForm({ ...form, injuriesOrLimitations: e.target.value })}
            />
          </div>

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Constraints'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
