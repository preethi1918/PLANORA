import { Routes, Route, Navigate } from 'react-router-dom';

function PlaceholderPage({ title, description }) {
  return (
    <main className="container" style={{ paddingBlock: '5rem' }}>
      <h1>{title}</h1>
      <p style={{ marginTop: '1rem' }}>{description}</p>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PlaceholderPage
            title="Planora"
            description="Predictable pricing and subscription management built for product teams."
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
