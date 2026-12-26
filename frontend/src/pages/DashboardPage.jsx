import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, RefreshCw, Zap } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  DualCurveCard,
  RadialMetricCard,
  buildSmoothPath,
} from '../components/TelemetryCards';
import { EmptyState, ErrorBanner, LoadingState } from '../components/StateViews';
import { dayShort, formatDateShort, humanizeLabel, statusTagClass } from '../utils/constants';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [planRes, statsRes, logsRes] = await Promise.all([
        api.get('/plans/active'),
        api.get('/logs/stats?days=30'),
        api.get('/logs?limit=8'),
      ]);
      setActivePlan(planRes.data.data.plan);
      setStats(statsRes.data.data.metrics);
      setRecentLogs(logsRes.data.data.logs || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const recalcFlagged = useMemo(
    () => recentLogs.length > 0 && recentLogs[0].needsRecalculation,
    [recentLogs]
  );

  const chartPaths = useMemo(() => {
    const ordered = [...recentLogs].reverse();
    const energyValues = ordered.map((l) => l.energyLevel).filter((v) => typeof v === 'number');
    const rpeValues = ordered
      .map((l) => l.perceivedEffort)
      .filter((v) => typeof v === 'number');
    return {
      primary: buildSmoothPath(energyValues) || undefined,
      secondary: buildSmoothPath(rpeValues) || undefined,
    };
  }, [recentLogs]);

  const completedSessions = useMemo(
    () => activePlan?.sessions?.filter((s) => s.status === 'completed').length || 0,
    [activePlan]
  );

  const nextPlannedSession = useMemo(
    () => activePlan?.sessions?.find((s) => s.status === 'planned') || activePlan?.sessions?.[0] || null,
    [activePlan]
  );

  return (
    <main className="page">
      <div className="container stack" style={{ gap: 24 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="eyebrow">Command Center</span>
            <h1 className="display-lg" style={{ marginTop: 8 }}>
              {user?.name ? `${user.name.split(' ')[0]}'s Training Week` : 'Training Week'}
            </h1>
          </div>

          <div className="page-actions">
            <Link to="/log" className="btn btn-primary btn-sm">
              <Zap size={15} />
              Quick Log
            </Link>
            <Link to="/plan" className="btn btn-secondary btn-sm">
              <Calendar size={15} />
              Manage Plan
            </Link>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={loadData} />

        {loading ? (
          <LoadingState label="Loading telemetry" />
        ) : (
          <>
            {recalcFlagged && (
              <div className="alert alert-warning">
                <div>
                  <strong style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: 12 }}>
                    Recalculation Recommended
                  </strong>
                  <div style={{ marginTop: 4 }}>
                    Your latest log showed a skipped session or low recovery. Rebalance the rest of
                    your week without cramming missed volume.
                  </div>
                </div>
                <Link to="/plan?recalculate=1" className="btn btn-primary btn-sm">
                  <RefreshCw size={14} />
                  Rebalance
                </Link>
              </div>
            )}

            <div className="grid-4">
              <div className="card card-compact">
                <div className="stat-label">Completion Rate</div>
                <div className="stat-value">
                  {stats?.completionRate ?? 0}
                  <span style={{ fontSize: 22, color: '#a1a1aa' }}>%</span>
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Last 30 days ({stats?.totalLogs ?? 0} logs)
                </span>
              </div>

              <div className="card card-compact">
                <div className="stat-label">Active Streak</div>
                <div className="stat-value">
                  {stats?.streakDays ?? 0}
                  <span style={{ fontSize: 20, color: '#a1a1aa', marginLeft: 4 }}>D</span>
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Consecutive active days
                </span>
              </div>

              <div className="card card-compact">
                <div className="stat-label">Avg Energy</div>
                <div className="stat-value">
                  {stats?.avgEnergy ?? '—'}
                  {stats?.avgEnergy !== null && stats?.avgEnergy !== undefined && (
                    <span style={{ fontSize: 20, color: '#a1a1aa' }}>/10</span>
                  )}
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Avg RPE: {stats?.avgRpe ?? '—'}
                </span>
              </div>

              <div className="card card-compact">
                <div className="stat-label">Logged Time</div>
                <div className="stat-value">
                  {stats?.totalMinutes ?? 0}
                  <span style={{ fontSize: 20, color: '#a1a1aa', marginLeft: 4 }}>M</span>
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Avg Sleep: {stats?.avgSleep ?? '—'}
                </span>
              </div>
            </div>

            <div className="dash-grid">
              <div className="stack">
                <div className="telemetry-pair">
                  <DualCurveCard
                    label="Energy vs Effort"
                    delta={stats?.avgEnergy ? `${stats.avgEnergy}/10` : 'NO DATA'}
                    primaryLabel="Energy"
                    secondaryLabel="RPE Load"
                    primaryPath={chartPaths.primary}
                    secondaryPath={chartPaths.secondary}
                  />
                  <RadialMetricCard
                    label="Plan Adherence"
                    value={
                      activePlan && activePlan.sessions.length > 0
                        ? (completedSessions / activePlan.sessions.length) * 100
                        : stats?.completionRate || 0
                    }
                    footerLabel="Sessions Done"
                    delta={
                      activePlan
                        ? `${completedSessions}/${activePlan.sessions.length}`
                        : '0/0'
                    }
                  />
                </div>

                {activePlan ? (
                  <div className="card">
                    <div className="card-header">
                      <div>
                        <div className="row" style={{ marginBottom: 8 }}>
                          <span className={`tag ${statusTagClass(activePlan.source)}`}>
                            {humanizeLabel(activePlan.source)}
                          </span>
                          <span className="tag">{humanizeLabel(activePlan.environmentSnapshot)}</span>
                        </div>
                        <h2 className="card-title">{activePlan.title}</h2>
                        {activePlan.loadCeiling && (
                          <p className="muted" style={{ fontSize: 13.5, margin: '6px 0 0' }}>
                            Load ceiling: {activePlan.loadCeiling}
                          </p>
                        )}
                      </div>
                      <Link to="/plan" className="btn btn-secondary btn-sm">
                        Open Plan
                        <ArrowRight size={14} />
                      </Link>
                    </div>

                    <div className="stack-sm">
                      {activePlan.sessions.map((session) => (
                        <div
                          key={session._id}
                          className="row-between"
                          style={{
                            padding: '12px 14px',
                            background: 'var(--bg-input)',
                            border: '1px solid var(--line-subtle)',
                            borderRadius: 6,
                          }}
                        >
                          <div className="row" style={{ gap: 14 }}>
                            <span
                              style={{
                                fontFamily: 'var(--font-display)',
                                fontWeight: 800,
                                fontSize: 15,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase',
                                color: '#f26430',
                                minWidth: 38,
                              }}
                            >
                              {dayShort(session.day)}
                            </span>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{session.title}</div>
                              <div className="subtle" style={{ fontSize: 12 }}>
                                {session.estimatedMinutes} min | RPE max {session.rpeCeiling}
                              </div>
                            </div>
                          </div>
                          <span className={`tag ${statusTagClass(session.status)}`}>
                            {session.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={Calendar}
                    title="No Active Weekly Plan"
                    description="Generate an adaptive workout plan tailored to your real schedule, equipment, and energy level using Gemini AI."
                    actionLabel="Generate Plan"
                    onAction={() => navigate('/plan')}
                  />
                )}
              </div>

              <div className="stack">
                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Next Session</h2>
                    {nextPlannedSession && (
                      <span className="tag tag-orange">{dayShort(nextPlannedSession.day)}</span>
                    )}
                  </div>
                  {nextPlannedSession ? (
                    <div className="stack-sm">
                      <div style={{ fontWeight: 700, fontSize: 17 }}>{nextPlannedSession.title}</div>
                      <div className="muted" style={{ fontSize: 13.5 }}>
                        {nextPlannedSession.focus || 'Balanced target session'}
                      </div>
                      <div className="row" style={{ marginTop: 4 }}>
                        <span className="tag">{nextPlannedSession.estimatedMinutes} min</span>
                        <span className="tag">{nextPlannedSession.intensity}</span>
                        <span className="tag">{nextPlannedSession.exercises?.length || 0} moves</span>
                      </div>
                      <Link
                        to={`/log?planId=${activePlan._id}&sessionId=${nextPlannedSession._id}`}
                        className="btn btn-primary btn-sm"
                        style={{ marginTop: 10 }}
                      >
                        Log This Session
                      </Link>
                    </div>
                  ) : (
                    <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                      Create or generate a plan to see your upcoming session.
                    </p>
                  )}
                </div>

                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Recent Logs</h2>
                    <Link to="/log" className="subtle" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      All
                    </Link>
                  </div>
                  {recentLogs.length === 0 ? (
                    <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                      No workouts logged yet. Log your first session in under 30 seconds.
                    </p>
                  ) : (
                    <div className="stack-sm">
                      {recentLogs.slice(0, 5).map((log) => (
                        <div
                          key={log._id}
                          className="row-between"
                          style={{
                            paddingBottom: 10,
                            borderBottom: '1px solid rgba(255,255,255,0.06)',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                              {log.sessionTitle || 'Workout Session'}
                            </div>
                            <div className="subtle" style={{ fontSize: 12 }}>
                              {formatDateShort(log.date)} | Energy {log.energyLevel}/10
                            </div>
                          </div>
                          <span className={`tag ${statusTagClass(log.completionStatus)}`}>
                            {log.completionStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <span className="eyebrow">Current Constraints</span>
                  <div className="row" style={{ marginTop: 12 }}>
                    <span className="tag">{humanizeLabel(user?.profile?.goal)}</span>
                    <span className="tag">{humanizeLabel(user?.profile?.environment)}</span>
                    <span className="tag">{user?.profile?.sessionDurationMin || 35} min</span>
                    <span className="tag tag-violet">{(user?.profile?.language || 'ka').toUpperCase()}</span>
                  </div>
                  <Link
                    to="/profile"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 16, width: '100%' }}
                  >
                    Edit Constraints
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
