import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Edit3,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, LoadingState } from '../components/StateViews';
import {
  DAYS,
  TRIGGER_TYPES,
  dayLabel,
  formatDateShort,
  humanizeLabel,
  statusTagClass,
} from '../utils/constants';

export function PlanPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [showGenerate, setShowGenerate] = useState(false);
  const [showRecalc, setShowRecalc] = useState(false);
  const [showNextWeek, setShowNextWeek] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [showEditMeta, setShowEditMeta] = useState(false);

  const [busyAction, setBusyAction] = useState('');

  // Forms
  const [genForm, setGenForm] = useState({
    notes: '',
    language: user?.profile?.language || 'en',
  });
  const [recalcForm, setRecalcForm] = useState({
    triggerType: 'low_sleep',
    reason: '',
    sleepScore: 4,
    energyLevel: 4,
    skippedSessionIds: [],
    language: user?.profile?.language || 'en',
  });
  const [nextWeekForm, setNextWeekForm] = useState({
    notes: '',
    language: user?.profile?.language || 'en',
  });
  const [editMetaForm, setEditMetaForm] = useState({
    title: '',
    summary: '',
    loadCeiling: '',
    status: 'active',
  });
  const [manualForm, setManualForm] = useState({
    title: '',
    summary: '',
    day: 'mon',
    sessionTitle: 'Full Body Strength',
    estimatedMinutes: 35,
    exerciseName: 'Goblet Squat',
    sets: 3,
    reps: '10-12',
  });

  const loadPlans = useCallback(async (preferredId = null) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/plans?limit=30');
      const list = data.data.plans || [];
      setPlans(list);
      if (list.length === 0) {
        setSelectedPlan(null);
      } else {
        const target =
          (preferredId && list.find((p) => p._id === preferredId)) ||
          list.find((p) => p.status === 'active') ||
          list[0];
        setSelectedPlan(target);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load workout plans.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (searchParams.get('recalculate') === '1' && selectedPlan) {
      setShowRecalc(true);
      searchParams.delete('recalculate');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, selectedPlan, setSearchParams]);

  const filteredPlans = plans.filter((p) => statusFilter === 'all' || p.status === statusFilter);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setBusyAction('generate');
    setError('');
    try {
      const { data } = await api.post('/ai/generate-plan', {
        notes: genForm.notes.trim(),
        language: genForm.language,
        save: true,
      });
      toast.success('Adaptive weekly plan generated and activated.');
      setShowGenerate(false);
      setGenForm((p) => ({ ...p, notes: '' }));
      await loadPlans(data.data.plan._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate AI plan.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleRecalculate = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (recalcForm.reason.trim().length < 2) {
      toast.error('Please describe why the plan needs to adapt.');
      return;
    }
    setBusyAction('recalculate');
    setError('');
    try {
      const { data } = await api.post('/ai/recalculate-plan', {
        planId: selectedPlan._id,
        triggerType: recalcForm.triggerType,
        reason: recalcForm.reason.trim(),
        sleepScore: Number(recalcForm.sleepScore),
        energyLevel: Number(recalcForm.energyLevel),
        skippedSessionIds: recalcForm.skippedSessionIds,
        language: recalcForm.language,
      });
      toast.success('Plan recalculated and load rebalanced.');
      setShowRecalc(false);
      setRecalcForm((p) => ({ ...p, reason: '', skippedSessionIds: [] }));
      await loadPlans(data.data.plan._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Recalculation failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleNextWeek = async (e) => {
    e.preventDefault();
    setBusyAction('nextweek');
    setError('');
    try {
      const { data } = await api.post('/ai/next-week', {
        planId: selectedPlan?._id,
        notes: nextWeekForm.notes.trim(),
        language: nextWeekForm.language,
        save: true,
      });
      toast.success('Next-week plan created from your real results.');
      setShowNextWeek(false);
      setNextWeekForm((p) => ({ ...p, notes: '' }));
      await loadPlans(data.data.plan._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not generate next-week plan.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    if (manualForm.title.trim().length < 2) {
      toast.error('Enter a plan title (at least 2 characters).');
      return;
    }
    setBusyAction('manual');
    setError('');
    try {
      const { data } = await api.post('/plans', {
        title: manualForm.title.trim(),
        summary: manualForm.summary.trim(),
        status: 'active',
        sessions: [
          {
            day: manualForm.day,
            title: manualForm.sessionTitle.trim(),
            estimatedMinutes: Number(manualForm.estimatedMinutes) || 35,
            exercises: [
              {
                name: manualForm.exerciseName.trim() || 'Bodyweight Squat',
                sets: Number(manualForm.sets) || 3,
                reps: manualForm.reps.trim() || '10',
              },
            ],
          },
        ],
      });
      toast.success('Manual workout plan created.');
      setShowManual(false);
      setManualForm({
        title: '',
        summary: '',
        day: 'mon',
        sessionTitle: 'Full Body Strength',
        estimatedMinutes: 35,
        exerciseName: 'Goblet Squat',
        sets: 3,
        reps: '10-12',
      });
      await loadPlans(data.data.plan._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create plan.'));
    } finally {
      setBusyAction('');
    }
  };

  const openEditMeta = () => {
    if (!selectedPlan) return;
    setEditMetaForm({
      title: selectedPlan.title || '',
      summary: selectedPlan.summary || '',
      loadCeiling: selectedPlan.loadCeiling || '',
      status: selectedPlan.status || 'active',
    });
    setShowEditMeta(true);
  };

  const handleUpdateMeta = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setBusyAction('editmeta');
    try {
      const { data } = await api.put(`/plans/${selectedPlan._id}`, editMetaForm);
      toast.success('Plan updated.');
      setShowEditMeta(false);
      await loadPlans(data.data.plan._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update plan.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Delete this workout plan permanently?')) return;
    setBusyAction(`del-${planId}`);
    try {
      await api.delete(`/plans/${planId}`);
      toast.success('Workout plan deleted.');
      await loadPlans();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete plan.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleSessionStatus = async (sessionId, nextStatus) => {
    if (!selectedPlan) return;
    try {
      const { data } = await api.patch(
        `/plans/${selectedPlan._id}/sessions/${sessionId}`,
        { status: nextStatus }
      );
      setSelectedPlan(data.data.plan);
      setPlans((prev) => prev.map((p) => (p._id === data.data.plan._id ? data.data.plan : p)));
      toast.success(`Session marked ${nextStatus}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update session.'));
    }
  };

  const toggleSkipId = (id) => {
    setRecalcForm((prev) => ({
      ...prev,
      skippedSessionIds: prev.skippedSessionIds.includes(id)
        ? prev.skippedSessionIds.filter((s) => s !== id)
        : [...prev.skippedSessionIds, id],
    }));
  };

  return (
    <main className="page">
      <div className="container stack" style={{ gap: 24 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="eyebrow">Training Architecture</span>
            <h1 className="display-lg" style={{ marginTop: 8 }}>
              Adaptive Workout Plans
            </h1>
          </div>

          <div className="page-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowGenerate(true)}>
              Generate AI Plan
            </button>
            {selectedPlan && (
              <>
                <button
                  type="button"
                  className="btn btn-violet btn-sm"
                  onClick={() => setShowRecalc(true)}
                >
                  <RefreshCw size={14} />
                  Recalculate
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowNextWeek(true)}
                >
                  Next Week
                  <ArrowRight size={14} />
                </button>
              </>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowManual(true)}>
              <Plus size={14} />
              Manual
            </button>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={loadPlans} />

        {loading ? (
          <LoadingState label="Loading workout plans" />
        ) : plans.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No Workout Plans Yet"
            description="Let Gemini generate a structured weekly split based on your profile constraints, or create a manual plan."
            actionLabel="Generate AI Plan"
            onAction={() => setShowGenerate(true)}
          />
        ) : (
          <div className="dash-grid" style={{ gridTemplateColumns: '300px minmax(0, 1fr)' }}>
            {/* Plan Selector Sidebar */}
            <aside className="stack">
              <div className="tab-bar" style={{ width: '100%' }}>
                {['all', 'active', 'completed', 'archived'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
                    style={{ flex: 1, padding: '8px 6px', fontSize: 11.5 }}
                    onClick={() => setStatusFilter(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="stack-sm">
                {filteredPlans.map((p) => {
                  const isSelected = selectedPlan?._id === p._id;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setSelectedPlan(p)}
                      style={{
                        textAlign: 'left',
                        padding: '16px',
                        borderRadius: 8,
                        border: `1px solid ${isSelected ? 'var(--accent-orange)' : 'var(--line-subtle)'}`,
                        background: isSelected ? 'var(--bg-card-elevated)' : 'var(--bg-card)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div className="row-between">
                        <span className={`tag ${statusTagClass(p.status)}`}>{p.status}</span>
                        <span className="subtle" style={{ fontSize: 11 }}>
                          {formatDateShort(p.weekStartDate)}
                        </span>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: 14.5, color: '#fff' }}>
                        {p.title}
                      </span>
                      <span className="subtle" style={{ fontSize: 12 }}>
                        {p.sessions?.length || 0} sessions | {humanizeLabel(p.source)}
                      </span>
                    </button>
                  );
                })}
                {filteredPlans.length === 0 && (
                  <div className="muted" style={{ fontSize: 13, padding: 12 }}>
                    No plans match this filter.
                  </div>
                )}
              </div>
            </aside>

            {/* Selected Plan Detail */}
            {selectedPlan && (
              <div className="stack">
                <div className="card">
                  <div className="card-header">
                    <div>
                      <div className="row" style={{ marginBottom: 10 }}>
                        <span className={`tag ${statusTagClass(selectedPlan.status)}`}>
                          {selectedPlan.status}
                        </span>
                        <span className={`tag ${statusTagClass(selectedPlan.source)}`}>
                          {humanizeLabel(selectedPlan.source)}
                        </span>
                        <span className="tag">{humanizeLabel(selectedPlan.goalSnapshot)}</span>
                        <span className="tag">{humanizeLabel(selectedPlan.environmentSnapshot)}</span>
                      </div>
                      <h2 className="display-md">{selectedPlan.title}</h2>
                    </div>

                    <div className="row">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={openEditMeta}>
                        <Edit3 size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeletePlan(selectedPlan._id)}
                        disabled={busyAction === `del-${selectedPlan._id}`}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>

                  {selectedPlan.summary && (
                    <p className="muted" style={{ margin: '0 0 14px', fontSize: 14.5 }}>
                      {selectedPlan.summary}
                    </p>
                  )}

                  {selectedPlan.loadCeiling && (
                    <div
                      style={{
                        padding: '12px 16px',
                        background: 'var(--bg-input)',
                        borderLeft: '3px solid var(--accent-violet)',
                        borderRadius: 4,
                        fontSize: 13.5,
                        marginBottom: 14,
                      }}
                    >
                      <strong style={{ color: '#c4b5fd', letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: 11 }}>
                        Weekly Load Ceiling
                      </strong>
                      <div style={{ marginTop: 4 }}>{selectedPlan.loadCeiling}</div>
                    </div>
                  )}

                  {selectedPlan.adaptationNotes?.length > 0 && (
                    <div className="stack-sm">
                      <span className="eyebrow">Coaching Adaptation Notes</span>
                      {selectedPlan.adaptationNotes.map((note, idx) => (
                        <div
                          key={idx}
                          style={{
                            fontSize: 13.5,
                            color: '#d4d4d8',
                            paddingLeft: 12,
                            borderLeft: '2px solid rgba(242,100,48,0.5)',
                          }}
                        >
                          {note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sessions */}
                {selectedPlan.sessions.map((session) => (
                  <article
                    key={session._id}
                    className={`session-card ${session.status === 'completed' ? 'completed' : ''} ${
                      session.status === 'skipped' ? 'skipped' : ''
                    }`}
                  >
                    <div className="row-between" style={{ flexWrap: 'wrap' }}>
                      <div>
                        <div className="row" style={{ marginBottom: 6 }}>
                          <span className="eyebrow">{dayLabel(session.day)}</span>
                          <span className={`tag ${statusTagClass(session.status)}`}>
                            {session.status}
                          </span>
                          <span className="tag">{session.estimatedMinutes} min</span>
                          <span className="tag">RPE max {session.rpeCeiling}</span>
                          {session.isActiveRest && <span className="tag tag-violet">Active Rest</span>}
                        </div>
                        <h3 className="card-title">{session.title}</h3>
                        {session.focus && (
                          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                            Focus: {session.focus}
                          </div>
                        )}
                      </div>

                      <div className="row">
                        <select
                          aria-label={`Status for ${session.title}`}
                          className="select"
                          style={{ width: 'auto', padding: '7px 10px', fontSize: 12.5 }}
                          value={session.status}
                          onChange={(e) => handleSessionStatus(session._id, e.target.value)}
                        >
                          <option value="planned">Planned</option>
                          <option value="completed">Completed</option>
                          <option value="partial">Partial</option>
                          <option value="skipped">Skipped</option>
                          <option value="rescheduled">Rescheduled</option>
                        </select>
                        <Link
                          to={`/log?planId=${selectedPlan._id}&sessionId=${session._id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Log
                        </Link>
                      </div>
                    </div>

                    {session.exercises?.length > 0 && (
                      <div style={{ overflowX: 'auto' }}>
                        <table className="exercise-table">
                          <thead>
                            <tr>
                              <th>Exercise</th>
                              <th>Sets</th>
                              <th>Reps</th>
                              <th>Rest</th>
                              <th>RPE</th>
                              <th>Equipment</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.exercises.map((ex, i) => (
                              <tr key={`${ex.name}-${i}`}>
                                <td>
                                  <div style={{ fontWeight: 600 }}>{ex.name}</div>
                                  {ex.notes && (
                                    <div className="subtle" style={{ fontSize: 12 }}>
                                      {ex.notes}
                                    </div>
                                  )}
                                </td>
                                <td className="tabular">{ex.sets}</td>
                                <td className="tabular">{ex.reps}</td>
                                <td className="tabular">{ex.restSeconds}s</td>
                                <td className="tabular">{ex.targetRpe}</td>
                                <td className="muted">{humanizeLabel(ex.equipment)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {session.mobilityNotes?.length > 0 && (
                      <div className="subtle" style={{ fontSize: 12.5 }}>
                        <strong style={{ color: '#a1a1aa' }}>Mobility:</strong>{' '}
                        {session.mobilityNotes.join(' | ')}
                      </div>
                    )}
                  </article>
                ))}

                {selectedPlan.recalculationHistory?.length > 0 && (
                  <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 14 }}>
                      Recalculation History
                    </h3>
                    <div className="stack-sm">
                      {selectedPlan.recalculationHistory.map((rec, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '12px 14px',
                            background: 'var(--bg-input)',
                            borderRadius: 6,
                            border: '1px solid var(--line-subtle)',
                            fontSize: 13.5,
                          }}
                        >
                          <div className="row-between" style={{ marginBottom: 4 }}>
                            <span className="tag tag-violet">{humanizeLabel(rec.triggerType)}</span>
                            <span className="subtle" style={{ fontSize: 12 }}>
                              {formatDateShort(rec.createdAt)}
                            </span>
                          </div>
                          <div>{rec.reason}</div>
                          {rec.aiSummary && (
                            <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                              {rec.aiSummary}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Generate AI Plan Modal */}
      {showGenerate && (
        <Modal title="Generate Adaptive Plan" onClose={() => setShowGenerate(false)}>
          <form onSubmit={handleGenerate} className="stack">
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Gemini builds a structured weekly schedule from your saved profile (
              {humanizeLabel(user?.profile?.goal)}, {humanizeLabel(user?.profile?.environment)},{' '}
              {user?.profile?.sessionDurationMin || 35} min).
            </p>
            <div className="field">
              <label htmlFor="gen-lang">Output Language</label>
              <select
                id="gen-lang"
                className="select"
                value={genForm.language}
                onChange={(e) => setGenForm({ ...genForm, language: e.target.value })}
              >
                <option value="en">English</option>
                <option value="ka">Georgian (KA)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="gen-notes">Context For This Week (Optional)</label>
              <textarea
                id="gen-notes"
                className="textarea"
                placeholder="Example: Exam week, prioritize shorter energizing workouts and shoulder mobility."
                value={genForm.notes}
                onChange={(e) => setGenForm({ ...genForm, notes: e.target.value })}
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowGenerate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyAction === 'generate'}>
                {busyAction === 'generate' ? 'Generating...' : 'Generate & Activate'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Recalculate Modal */}
      {showRecalc && selectedPlan && (
        <Modal title="Instant Plan Recalculation" onClose={() => setShowRecalc(false)}>
          <form onSubmit={handleRecalculate} className="stack">
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="recalc-trigger">Trigger Type</label>
                <select
                  id="recalc-trigger"
                  className="select"
                  value={recalcForm.triggerType}
                  onChange={(e) => setRecalcForm({ ...recalcForm, triggerType: e.target.value })}
                >
                  {TRIGGER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="recalc-sleep">Sleep Score (1-10)</label>
                <div className="slider-row">
                  <input
                    id="recalc-sleep"
                    type="range"
                    min="1"
                    max="10"
                    className="slider"
                    value={recalcForm.sleepScore}
                    onChange={(e) => setRecalcForm({ ...recalcForm, sleepScore: e.target.value })}
                  />
                  <span className="slider-score">{recalcForm.sleepScore}</span>
                </div>
              </div>
              <div className="field">
                <label htmlFor="recalc-energy">Energy Level (1-10)</label>
                <div className="slider-row">
                  <input
                    id="recalc-energy"
                    type="range"
                    min="1"
                    max="10"
                    className="slider"
                    value={recalcForm.energyLevel}
                    onChange={(e) => setRecalcForm({ ...recalcForm, energyLevel: e.target.value })}
                  />
                  <span className="slider-score">{recalcForm.energyLevel}</span>
                </div>
              </div>
            </div>

            <div className="field">
              <label>Mark Skipped Sessions (Optional)</label>
              <div className="chip-group">
                {selectedPlan.sessions
                  .filter((s) => s.status !== 'completed')
                  .map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      className={`chip ${recalcForm.skippedSessionIds.includes(s._id) ? 'selected' : ''}`}
                      onClick={() => toggleSkipId(s._id)}
                    >
                      {s.day.toUpperCase()} — {s.title.slice(0, 22)}
                    </button>
                  ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="recalc-reason">What Changed?</label>
              <textarea
                id="recalc-reason"
                className="textarea"
                placeholder="Example: Slept 4 hours and missed Wednesday session due to deadline."
                value={recalcForm.reason}
                onChange={(e) => setRecalcForm({ ...recalcForm, reason: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="recalc-lang">Output Language</label>
              <select
                id="recalc-lang"
                className="select"
                value={recalcForm.language}
                onChange={(e) => setRecalcForm({ ...recalcForm, language: e.target.value })}
              >
                <option value="en">English</option>
                <option value="ka">Georgian (KA)</option>
              </select>
            </div>

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowRecalc(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-violet btn-sm" disabled={busyAction === 'recalculate'}>
                {busyAction === 'recalculate' ? 'Recalculating...' : 'Rebalance Week'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Next Week Modal */}
      {showNextWeek && (
        <Modal title="Smart Next-Week Plan" onClose={() => setShowNextWeek(false)}>
          <form onSubmit={handleNextWeek} className="stack">
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Evolves your current plan using the last 14 days of real logs instead of starting from
              scratch.
            </p>
            <div className="field">
              <label htmlFor="nw-lang">Output Language</label>
              <select
                id="nw-lang"
                className="select"
                value={nextWeekForm.language}
                onChange={(e) => setNextWeekForm({ ...nextWeekForm, language: e.target.value })}
              >
                <option value="en">English</option>
                <option value="ka">Georgian (KA)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="nw-notes">Next Week Notes (Optional)</label>
              <textarea
                id="nw-notes"
                className="textarea"
                placeholder="Example: Normal work schedule resumes next week, ready for gradual progression."
                value={nextWeekForm.notes}
                onChange={(e) => setNextWeekForm({ ...nextWeekForm, notes: e.target.value })}
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNextWeek(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyAction === 'nextweek'}>
                {busyAction === 'nextweek' ? 'Building...' : 'Build Next Week'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Manual Create Modal */}
      {showManual && (
        <Modal title="Create Manual Plan" onClose={() => setShowManual(false)}>
          <form onSubmit={handleCreateManual} className="form-grid">
            <div className="field full">
              <label htmlFor="man-title">Plan Title</label>
              <input
                id="man-title"
                className="input"
                value={manualForm.title}
                onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
                placeholder="Week 1 Strength Foundation"
                required
              />
            </div>
            <div className="field full">
              <label htmlFor="man-summary">Summary</label>
              <input
                id="man-summary"
                className="input"
                value={manualForm.summary}
                onChange={(e) => setManualForm({ ...manualForm, summary: e.target.value })}
                placeholder="Custom baseline split"
              />
            </div>
            <div className="field">
              <label htmlFor="man-day">Session Day</label>
              <select
                id="man-day"
                className="select"
                value={manualForm.day}
                onChange={(e) => setManualForm({ ...manualForm, day: e.target.value })}
              >
                {DAYS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.full}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="man-min">Minutes</label>
              <input
                id="man-min"
                type="number"
                min="5"
                max="180"
                className="input"
                value={manualForm.estimatedMinutes}
                onChange={(e) => setManualForm({ ...manualForm, estimatedMinutes: e.target.value })}
              />
            </div>
            <div className="field full">
              <label htmlFor="man-sess">Session Title</label>
              <input
                id="man-sess"
                className="input"
                value={manualForm.sessionTitle}
                onChange={(e) => setManualForm({ ...manualForm, sessionTitle: e.target.value })}
              />
            </div>
            <div className="field full">
              <label htmlFor="man-ex">First Exercise</label>
              <input
                id="man-ex"
                className="input"
                value={manualForm.exerciseName}
                onChange={(e) => setManualForm({ ...manualForm, exerciseName: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="man-sets">Sets</label>
              <input
                id="man-sets"
                type="number"
                min="1"
                max="15"
                className="input"
                value={manualForm.sets}
                onChange={(e) => setManualForm({ ...manualForm, sets: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="man-reps">Reps</label>
              <input
                id="man-reps"
                className="input"
                value={manualForm.reps}
                onChange={(e) => setManualForm({ ...manualForm, reps: e.target.value })}
              />
            </div>
            <div className="field full row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowManual(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyAction === 'manual'}>
                {busyAction === 'manual' ? 'Saving...' : 'Create Plan'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Metadata Modal */}
      {showEditMeta && (
        <Modal title="Edit Plan Details" onClose={() => setShowEditMeta(false)}>
          <form onSubmit={handleUpdateMeta} className="stack">
            <div className="field">
              <label htmlFor="edit-title">Title</label>
              <input
                id="edit-title"
                className="input"
                value={editMetaForm.title}
                onChange={(e) => setEditMetaForm({ ...editMetaForm, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
                className="select"
                value={editMetaForm.status}
                onChange={(e) => setEditMetaForm({ ...editMetaForm, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-ceil">Load Ceiling</label>
              <input
                id="edit-ceil"
                className="input"
                value={editMetaForm.loadCeiling}
                onChange={(e) => setEditMetaForm({ ...editMetaForm, loadCeiling: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-summary">Summary</label>
              <textarea
                id="edit-summary"
                className="textarea"
                value={editMetaForm.summary}
                onChange={(e) => setEditMetaForm({ ...editMetaForm, summary: e.target.value })}
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowEditMeta(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyAction === 'editmeta'}>
                {busyAction === 'editmeta' ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <div className="row-between" style={{ marginBottom: 20 }}>
          <h2 className="display-md">{title}</h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close modal"
            style={{ padding: 6 }}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
