import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import heroAthlete from '../assets/hero-athlete.jpg';
import { DualCurveCard, RadialMetricCard } from '../components/TelemetryCards';
import { useAuth } from '../context/AuthContext';

const CYCLE_STEPS = [
  {
    index: '01',
    title: 'Capture Constraints',
    description:
      'Set your real weekly days, session time budget, available home or gym equipment, and baseline recovery score.',
  },
  {
    index: '02',
    title: 'Structured Plan',
    description:
      'Gemini builds a balanced weekly split with explicit RPE load ceilings, mobility focus, and realistic exercise counts.',
  },
  {
    index: '03',
    title: 'Sub-30s Logging',
    description:
      'One-tap completion, perceived effort, energy, and sleep check-in. Zero guesswork, zero noisy chatbot threads.',
  },
  {
    index: '04',
    title: 'Instant Rebalance',
    description:
      'Missed a session or slept poorly? Load automatically redistributes across your remaining days without guilt.',
  },
];

const RIGID_LIST = [
  'Static templates ignore work deadlines, exams, and bad sleep.',
  'Missing one session breaks the week and creates guilt.',
  'Generic open chatbots generate walls of text without tracking state.',
  'Switching between home dumbbells and a gym breaks progression.',
];

const ADAPTIVE_LIST = [
  'Every plan obeys your real schedule, equipment, and recovery ceiling.',
  'Skipped workouts trigger balanced redistribution, never punishment.',
  'Structured JSON plans persist directly in MongoDB with full CRUD control.',
  'Weekly synthesis turns logged data into concrete next-week adjustments.',
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main>
      <section className="hero">
        <img src={heroAthlete} alt="Athlete resting in dark concrete gym" className="hero-bg" />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="container hero-content">
          <div aria-hidden="true" />
          <div className="hero-right">
            <span className="eyebrow">Adaptive Performance System</span>
            <h1 className="display-xl">
              Train Smarter.
              <br />
              Stay Consistent.
            </h1>
            <p className="hero-copy">
              An adaptive AI coaching engine built for real schedules. Structured weekly plans,
              under-30-second logging, and automatic load rebalancing powered by Google Gemini.
            </p>
            <div className="hero-cta-row">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-primary">
                {isAuthenticated ? 'Open Dashboard' : 'Start Training'}
                <ArrowRight size={16} />
              </Link>
              <Link to={isAuthenticated ? '/plan' : '/login'} className="btn btn-secondary">
                {isAuthenticated ? 'View Active Plan' : 'Sign In'}
              </Link>
            </div>
          </div>
        </div>

        <div className="container hero-bottom">
          <div className="telemetry-pair">
            <DualCurveCard
              label="Varied Training"
              delta="+25%"
              primaryLabel="Progress"
              secondaryLabel="Old Habits"
            />
            <RadialMetricCard
              label="Training Intensity"
              value={92}
              footerLabel="Consistency"
              delta="+20%"
            />
          </div>
          <div aria-hidden="true" />
        </div>
      </section>

      <section id="cycle" className="band band-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">System Architecture</span>
              <h2 className="display-lg" style={{ marginTop: 10 }}>
                Four-Step Adaptive Cycle
              </h2>
            </div>
            <p>
              Built around structured JSON generation and deterministic progress metrics — not
              open-ended chat fatigue.
            </p>
          </div>

          <div className="cycle-grid">
            {CYCLE_STEPS.map((step) => (
              <article key={step.index} className="cycle-card">
                <span className="cycle-index">{step.index}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="approach" className="band">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Why Adaptation Wins</span>
              <h2 className="display-lg" style={{ marginTop: 10 }}>
                Built For Real Weeks
              </h2>
            </div>
            <p>
              Consistency holds when your training program absorbs disruption instead of breaking
              the moment life gets unpredictable.
            </p>
          </div>

          <div className="compare-grid">
            <div className="compare-card">
              <span className="tag">Static Templates</span>
              <h3 className="display-md" style={{ marginTop: 16 }}>
                Rigid Universal Plans
              </h3>
              <ul className="compare-list">
                {RIGID_LIST.map((item) => (
                  <li key={item}>
                    <Minus size={16} color="#71717a" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span className="muted">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="compare-card highlight">
              <span className="tag tag-orange">FitPulse AI</span>
              <h3 className="display-md" style={{ marginTop: 16 }}>
                Dynamic Recalculation
              </h3>
              <ul className="compare-list">
                {ADAPTIVE_LIST.map((item) => (
                  <li key={item}>
                    <Check size={16} color="#f26430" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <div
            className="card"
            style={{
              padding: '48px 40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 24,
              borderColor: 'rgba(242, 100, 48, 0.35)',
            }}
          >
            <div>
              <span className="eyebrow">Ready To Build Momentum</span>
              <h2 className="display-lg" style={{ marginTop: 10 }}>
                Generate Your Adaptive Week
              </h2>
            </div>
            <Link to={isAuthenticated ? '/plan' : '/register'} className="btn btn-primary">
              {isAuthenticated ? 'Go To Training Plan' : 'Create Account'}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
