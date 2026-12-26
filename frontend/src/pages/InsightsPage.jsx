import { useCallback, useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, LoadingState } from '../components/StateViews';
import { RadialMetricCard } from '../components/TelemetryCards';
import { formatDateShort } from '../utils/constants';

export function InsightsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [periodDays, setPeriodDays] = useState(14);
  const [language, setLanguage] = useState(user?.profile?.language || 'en');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, insRes] = await Promise.all([
        api.get(`/logs/stats?days=${periodDays}`),
        api.get('/ai/insights?limit=10'),
      ]);
      setStats(statsRes.data.data.metrics);
      setInsights(insRes.data.data.insights || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load progress insights.'));
    } finally {
      setLoading(false);
    }
  }, [periodDays]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const { data } = await api.post('/ai/insights', {
        periodDays: Number(periodDays),
        language,
      });
      setInsights((prev) => [data.data.insight, ...prev]);
      toast.success('Progress synthesis generated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Log at least one workout before generating insights.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <main className="page">
      <div className="container stack" style={{ gap: 24 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="eyebrow">Progress Synthesis</span>
            <h1 className="display-lg" style={{ marginTop: 8 }}>
              Coaching Insights
            </h1>
          </div>

          <div className="page-actions">
            <select
              aria-label="Period"
              className="select"
              style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}
              value={periodDays}
              onChange={(e) => setPeriodDays(Number(e.target.value))}
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>

            <select
              aria-label="Output language"
              className="select"
              style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="ka">Georgian (KA)</option>
            </select>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? 'Synthesizing...' : 'Synthesize Insights'}
            </button>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={loadData} />

        {loading ? (
          <LoadingState label="Analyzing training history" />
        ) : (
          <>
            <div className="grid-4">
              <RadialMetricCard
                label="Completion Rate"
                value={stats?.completionRate ?? 0}
                footerLabel={`${stats?.completedCount ?? 0} Done`}
                delta={`${periodDays}D`}
              />
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div className="stat-label">Energy Average</div>
                <div className="stat-value">
                  {stats?.avgEnergy ?? '—'}
                  {stats?.avgEnergy !== null && stats?.avgEnergy !== undefined && (
                    <span style={{ fontSize: 22, color: '#a1a1aa' }}>/10</span>
                  )}
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Sleep Avg: {stats?.avgSleep ?? '—'}/10
                </span>
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div className="stat-label">Effort (RPE)</div>
                <div className="stat-value">
                  {stats?.avgRpe ?? '—'}
                  {stats?.avgRpe !== null && stats?.avgRpe !== undefined && (
                    <span style={{ fontSize: 22, color: '#a1a1aa' }}>/10</span>
                  )}
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Partial: {stats?.partialCount ?? 0} | Skipped: {stats?.skippedCount ?? 0}
                </span>
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div className="stat-label">Active Minutes</div>
                <div className="stat-value">
                  {stats?.totalMinutes ?? 0}
                  <span style={{ fontSize: 20, color: '#a1a1aa', marginLeft: 4 }}>M</span>
                </div>
                <span className="subtle" style={{ fontSize: 12.5 }}>
                  Streak: {stats?.streakDays ?? 0} days
                </span>
              </div>
            </div>

            {insights.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No Synthesized Insights Yet"
                description="Turn your recent logs into clear coaching takeaways — wins, fatigue watchouts, and a focused next-week strategy."
                actionLabel="Synthesize Insights"
                onAction={handleGenerate}
              />
            ) : (
              <div className="stack">
                {insights.map((insight) => (
                  <article key={insight._id} className="card stack">
                    <div className="row-between" style={{ flexWrap: 'wrap' }}>
                      <div className="row">
                        <span className="tag tag-violet">Gemini Synthesis</span>
                        <span className="tag">{insight.periodDays} Day Window</span>
                        <span className="tag">
                          {insight.metricsSnapshot?.completionRate ?? 0}% Rate
                        </span>
                      </div>
                      <span className="subtle" style={{ fontSize: 12 }}>
                        {formatDateShort(insight.createdAt)}
                      </span>
                    </div>

                    <div>
                      <h2 className="display-md">{insight.headline}</h2>
                      <p className="muted" style={{ margin: '10px 0 0', fontSize: 14.5 }}>
                        {insight.summary}
                      </p>
                    </div>

                    <div className="grid-3">
                      <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 6, border: '1px solid var(--line-subtle)' }}>
                        <div className="eyebrow" style={{ color: '#4ade80', marginBottom: 10 }}>
                          Wins
                        </div>
                        <div className="stack-sm">
                          {(insight.wins || []).map((w, i) => (
                            <div key={i} style={{ fontSize: 13.5, color: '#e4e4e7' }}>
                              {w}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 6, border: '1px solid var(--line-subtle)' }}>
                        <div className="eyebrow" style={{ color: '#fbbf24', marginBottom: 10 }}>
                          Watchouts
                        </div>
                        <div className="stack-sm">
                          {(insight.watchouts || []).map((w, i) => (
                            <div key={i} style={{ fontSize: 13.5, color: '#e4e4e7' }}>
                              {w}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 6, border: '1px solid var(--line-subtle)' }}>
                        <div className="eyebrow" style={{ color: '#b794f6', marginBottom: 10 }}>
                          Recommendations
                        </div>
                        <div className="stack-sm">
                          {(insight.recommendations || []).map((r, i) => (
                            <div key={i} style={{ fontSize: 13.5, color: '#e4e4e7' }}>
                              {r}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {insight.nextWeekStrategy && (
                      <div
                        style={{
                          padding: '14px 16px',
                          background: 'rgba(242, 100, 48, 0.08)',
                          borderLeft: '3px solid var(--accent-orange)',
                          borderRadius: 4,
                        }}
                      >
                        <div className="eyebrow" style={{ marginBottom: 4 }}>
                          Next-Week Strategy
                        </div>
                        <div style={{ fontSize: 14 }}>{insight.nextWeekStrategy}</div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
