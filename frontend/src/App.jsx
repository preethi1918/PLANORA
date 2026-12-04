import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import ScrollToTop from './components/navigation/ScrollToTop.jsx';

function RouteView({ title, subtitle }) {
  return (
    <section className="hero-section">
      <div className="container hero-inner">
        <h1 className="hero-title">{title}</h1>
        <p className="hero-subtitle">{subtitle}</p>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route
            path="/"
            element={
              <RouteView
                title="Predictable pricing built for teams that ship on schedule."
                subtitle="Start free with up to three projects, then scale into unlimited workspaces, custom workflows, and priority support."
              />
            }
          />
          <Route
            path="/features"
            element={<RouteView title="Planora Features" subtitle="Structured workflows, analytics, and team controls." />}
          />
          <Route
            path="/pricing"
            element={<RouteView title="Simple, predictable pricing" subtitle="Choose Starter, Professional, or Business." />}
          />
          <Route
            path="/about"
            element={<RouteView title="About Planora" subtitle="Built for calm, transparent SaaS delivery." />}
          />
          <Route
            path="/contact"
            element={<RouteView title="Contact Planora" subtitle="Reach our product and billing specialists." />}
          />
          <Route
            path="/faq"
            element={<RouteView title="Frequently asked questions" subtitle="Answers about plans, annual billing, and invoices." />}
          />
          <Route
            path="/login"
            element={<RouteView title="Sign in to Planora" subtitle="Access your workspace subscription and invoices." />}
          />
          <Route
            path="/register"
            element={<RouteView title="Create your Planora account" subtitle="Start free in under a minute." />}
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
