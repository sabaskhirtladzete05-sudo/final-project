import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RefreshCw, Trash2, Zap } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, LoadingState } from '../components/StateViews';
import { dayShort, formatDateShort, statusTagClass } from '../utils/constants';

export function LogPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [activePlan, setActivePlan] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [recalcPrompt, setRecalcPrompt] = useState(false);

  const [form, setForm] = useState({
    sessionId: searchParams.get('sessionId') || '',
    completionStatus: 'completed',
    perceivedEffort: 7,
    energyLevel: 7,
    sleepScore: 7,
    durationMinutes: '',
    skippedReason: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [planRes, logsRes] = await Promise.all([
        api.get('/plans/active'),
        api.get('/logs?limit=30'),
      ]);
      const plan = planRes.data.data.plan;
      setActivePlan(plan);
      setLogs(logsRes.data.data.logs || []);

      const preselected = searchParams.get('sessionId');
      if (plan && preselected && plan.sessions.some((s) => s._id === preselected)) {
        setForm((prev) => ({ ...prev, sessionId: preselected }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load workout logs.'));
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setRecalcPrompt(false);

    const payload = {
      completionStatus: form.completionStatus,
      energyLevel: Number(form.energyLevel),
      sleepScore: Number(form.sleepScore),
      notes: form.notes.trim(),
    };

    if (form.completionStatus !== 'skipped') {
      payload.perceivedEffort = Number(form.perceivedEffort);
    } else if (form.skippedReason.trim()) {
      payload.skippedReason = form.skippedReason.trim();
    }

    if (form.durationMinutes !== '') {
      payload.durationMinutes = Number(form.durationMinutes);
    }

    if (activePlan && form.sessionId) {
      payload.plan = activePlan._id;
      payload.sessionId = form.sessionId;
    }

    try {
      const { data } = await api.post('/logs', payload);
      if (data.data.recalculationRecommended) {
        setRecalcPrompt(true);
        toast.info('Logged. Recalculation recommended based on recovery or missed session.');
      } else {
        toast.success('Workout logged successfully.');
      }
      setForm((prev) => ({
        ...prev,
        sessionId: '',
        skippedReason: '',
        notes: '',
        durationMinutes: '',
      }));
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to log workout.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workout log?')) return;
    try {
      await api.delete(`/logs/${id}`);
      toast.success('Log deleted.');
      setLogs((prev) => prev.filter((l) => l._id !== id));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete log.'));
    }
  };

  return (
    <main className="page">
      <div className="container stack" style={{ gap: 24 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="eyebrow">Sub-30-Second Check-In</span>
            <h1 className="display-lg" style={{ marginTop: 8 }}>
              Quick Workout Log
            </h1>
          </div>
          <Link to="/insights" className="btn btn-secondary btn-sm">
            View Insights
          </Link>
        </div>

        <ErrorBanner message={error} onRetry={loadData} />

        {recalcPrompt && (
          <div className="alert alert-warning">
            <div>
              <strong style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: 12 }}>
                Adaptive Recalculation Triggered
              </strong>
              <div style={{ marginTop: 4 }}>
                Because this workout was skipped or recovery was low, FitPulse recommends
                rebalancing your remaining week.
              </div>
            </div>
            <Link to="/plan?recalculate=1" className="btn btn-primary btn-sm">
              <RefreshCw size={14} />
              Rebalance Plan
            </Link>
          </div>
        )}

        <div className="dash-grid" style={{ gridTemplateColumns: '0.95fr 1.05fr' }}>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Log Session</h2>
              <span className="tag tag-orange">
                <Zap size={12} />
                Fast Log
              </span>
            </div>

            <form onSubmit={handleSubmit} className="stack">
              <div className="field">
                <label>Completion Status</label>
                <div className="chip-group">
                  {['completed', 'partial', 'skipped'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`chip ${form.completionStatus === status ? 'selected' : ''}`}
                      onClick={() => setForm({ ...form, completionStatus: status })}
                      style={{ flex: 1, textAlign: 'center' }}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {activePlan && activePlan.sessions?.length > 0 && (
                <div className="field">
                  <label htmlFor="log-session">Linked Plan Session (Optional)</label>
                  <select
                    id="log-session"
                    className="select"
                    value={form.sessionId}
                    onChange={(e) => setForm({ ...form, sessionId: e.target.value })}
                  >
                    <option value="">Freestyle / Unlinked session</option>
                    {activePlan.sessions.map((s) => (
                      <option key={s._id} value={s._id}>
                        {dayShort(s.day)} — {s.title} ({s.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.completionStatus !== 'skipped' ? (
                <div className="field">
                  <label htmlFor="log-rpe">Perceived Effort (RPE 1-10)</label>
                  <div className="slider-row">
                    <input
                      id="log-rpe"
                      type="range"
                      min="1"
                      max="10"
                      className="slider"
                      value={form.perceivedEffort}
                      onChange={(e) => setForm({ ...form, perceivedEffort: e.target.value })}
                    />
                    <span className="slider-score">{form.perceivedEffort}</span>
                  </div>
                </div>
              ) : (
                <div className="field">
                  <label htmlFor="log-skip-reason">Skipped Reason</label>
                  <input
                    id="log-skip-reason"
                    className="input"
                    placeholder="Late shift, exam week, poor recovery..."
                    value={form.skippedReason}
                    onChange={(e) => setForm({ ...form, skippedReason: e.target.value })}
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="log-energy">Energy Level (1-10)</label>
                <div className="slider-row">
                  <input
                    id="log-energy"
                    type="range"
                    min="1"
                    max="10"
                    className="slider"
                    value={form.energyLevel}
                    onChange={(e) => setForm({ ...form, energyLevel: e.target.value })}
                  />
                  <span className="slider-score">{form.energyLevel}</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="log-sleep">Sleep Quality (1-10)</label>
                <div className="slider-row">
                  <input
                    id="log-sleep"
                    type="range"
                    min="1"
                    max="10"
                    className="slider"
                    value={form.sleepScore}
                    onChange={(e) => setForm({ ...form, sleepScore: e.target.value })}
                  />
                  <span className="slider-score">{form.sleepScore}</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="log-duration">Duration Minutes (Optional)</label>
                <input
                  id="log-duration"
                  type="number"
                  min="0"
                  max="300"
                  className="input"
                  placeholder="Auto-fills from linked session"
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="log-notes">Notes (Optional)</label>
                <textarea
                  id="log-notes"
                  className="textarea"
                  placeholder="Quick note on form, mood, or time constraints..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving Log...' : 'Save Workout Log'}
              </button>
            </form>
          </section>

          <section className="stack">
            <h2 className="card-title">Log History ({logs.length})</h2>
            {loading ? (
              <LoadingState label="Loading logs" />
            ) : logs.length === 0 ? (
              <EmptyState
                title="No Logs Recorded"
                description="Use the quick log form to track completion, effort, energy, and sleep."
              />
            ) : (
              <div className="stack-sm">
                {logs.map((log) => (
                  <article key={log._id} className="card card-compact">
                    <div className="row-between" style={{ marginBottom: 8 }}>
                      <div className="row">
                        <span className={`tag ${statusTagClass(log.completionStatus)}`}>
                          {log.completionStatus}
                        </span>
                        {log.needsRecalculation && (
                          <span className="tag tag-orange">Recalc Flag</span>
                        )}
                      </div>
                      <div className="row">
                        <span className="subtle" style={{ fontSize: 12 }}>
                          {formatDateShort(log.date)}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: 4 }}
                          onClick={() => handleDelete(log._id)}
                          aria-label="Delete log"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>
                      {log.sessionTitle || 'Workout Session'}
                    </div>

                    <div className="row" style={{ marginTop: 8 }}>
                      <span className="tag">Energy {log.energyLevel}/10</span>
                      {log.perceivedEffort !== null && log.perceivedEffort !== undefined && (
                        <span className="tag">RPE {log.perceivedEffort}/10</span>
                      )}
                      {log.sleepScore !== null && log.sleepScore !== undefined && (
                        <span className="tag">Sleep {log.sleepScore}/10</span>
                      )}
                      {log.durationMinutes ? (
                        <span className="tag">{log.durationMinutes} min</span>
                      ) : null}
                    </div>

                    {(log.skippedReason || log.notes) && (
                      <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>
                        {log.skippedReason || log.notes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
