import { useState } from 'react';
import { Mail, MapPin, Clock } from 'lucide-react';
import Alert from '../components/ui/Alert.jsx';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', topic: 'Sales & Pricing', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid work email address.';
    }
    if (form.message.trim().length < 15) {
      next.message = 'Please include at least 15 characters describing your inquiry.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
    setForm({ name: '', email: '', topic: 'Sales & Pricing', message: '' });
  };

  return (
    <section className="py-16">
      <div className="container max-w-5xl">
        <div className="section-header mb-12">
          <span className="section-eyebrow">Contact</span>
          <h1 className="hero-title text-3xl sm:text-4xl">Talk with the Planora team</h1>
          <p className="section-subtitle">
            Questions about Business onboarding, annual invoicing, or custom team capacity? Reach
            out below.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <div className="surface-card p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Mail size={20} className="mt-0.5 text-[var(--accent-lime-ink)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-navy-950">Support & Billing Email</h2>
                  <p className="text-sm text-navy-600 mt-0.5">support@planora.in</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock size={20} className="mt-0.5 text-[var(--accent-lime-ink)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-navy-950">Response Window</h2>
                  <p className="text-sm text-navy-600 mt-0.5">
                    Monday – Friday, 9:30 AM – 6:30 PM IST (Priority SLA for Pro & Business)
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin size={20} className="mt-0.5 text-[var(--accent-lime-ink)] shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-navy-950">Operations Hub</h2>
                  <p className="text-sm text-navy-600 mt-0.5">Bengaluru, Karnataka, India</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form onSubmit={handleSubmit} noValidate className="surface-card p-6 sm:p-8 space-y-5">
              {submitted && (
                <Alert
                  tone="success"
                  title="Inquiry recorded"
                  message="Thank you for reaching out. Our team will respond to your email shortly."
                  onClose={() => setSubmitted(false)}
                />
              )}

              <div>
                <label htmlFor="contact-name" className="form-label">
                  Full name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Priya Sharma"
                />
                {errors.name && <p className="form-error">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="contact-email" className="form-label">
                  Work email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="priya@company.in"
                />
                {errors.email && <p className="form-error">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="contact-topic" className="form-label">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  className="form-input"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                >
                  <option>Sales & Pricing</option>
                  <option>Annual Billing & Invoices</option>
                  <option>Business Plan Onboarding</option>
                  <option>Technical Support</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="form-label">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  className="form-input py-2.5"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your team size, workspace needs, or billing question..."
                />
                {errors.message && <p className="form-error">{errors.message}</p>}
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                Send message
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
