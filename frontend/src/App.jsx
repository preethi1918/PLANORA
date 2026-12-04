import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import ScrollToTop from './components/navigation/ScrollToTop.jsx';
import HomePage from './pages/HomePage.jsx';
import FeaturesPage from './pages/FeaturesPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import FaqPage from './pages/FaqPage.jsx';

function RoutePlaceholder({ title, subtitle }) {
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
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route
            path="/pricing"
            element={
              <RoutePlaceholder
                title="Simple, predictable pricing"
                subtitle="Starter, Professional, and Business plans with monthly and yearly billing."
              />
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route
            path="/login"
            element={
              <RoutePlaceholder
                title="Sign in to Planora"
                subtitle="Access your workspace subscription and invoices."
              />
            }
          />
          <Route
            path="/register"
            element={
              <RoutePlaceholder
                title="Create your Planora account"
                subtitle="Start free in under a minute."
              />
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
