import { Link } from 'react-router-dom';
import { BrandMark, TbcLogoLink } from './BrandMark';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="stack-sm">
          <BrandMark />
          <span className="subtle" style={{ fontSize: 12.5 }}>
            Adaptive coaching system built for real schedules. Powered by Gemini API.
          </span>
        </div>

        <div className="row" style={{ gap: 20 }}>
          <Link to="/dashboard" className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Dashboard
          </Link>
          <Link to="/plan" className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Training
          </Link>
          <Link to="/insights" className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Insights
          </Link>
          <TbcLogoLink />
        </div>
      </div>
    </footer>
  );
}
