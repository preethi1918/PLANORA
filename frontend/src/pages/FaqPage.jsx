import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

const FAQS = [
  {
    q: 'How does annual billing savings work?',
    a: 'Choosing annual billing saves 25% compared to paying month-to-month. Professional drops from ₹799/mo to ₹599/mo equivalent (₹7,188 billed annually, saving ₹2,400/year), and Business drops from ₹1,499/mo to ₹1,124/mo equivalent (₹13,488 billed annually, saving ₹4,500/year).',
  },
  {
    q: 'Can I start on Starter without entering payment details?',
    a: 'Yes. The Starter plan is ₹0 per month with up to 3 projects, basic task management, 1 GB storage, and community support. No card or payment step is required.',
  },
  {
    q: 'When do upgrades, downgrades, and cancellations take effect?',
    a: 'Upgrades activate immediately once your payment signature is verified by the backend. Downgrades adjust your plan tier consistently and are recorded in your subscription history. Cancelling stops automatic renewal while preserving your billing records and downloadable invoices.',
  },
  {
    q: 'How are payments verified in Planora?',
    a: 'Planora calculates the exact INR order total on the backend—never trusting amounts submitted by the browser—and verifies payment signatures via HMAC-SHA256 before activating any paid subscription. In development without live gateway keys, Planora runs a clearly labelled Sandbox Payment Simulator.',
  },
  {
    q: 'Can I download PDF invoices for my company accounting?',
    a: 'Yes. Every verified payment generates a numbered invoice accessible under Dashboard > Invoices with one-click PDF download.',
  },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="faq-section">
      <div className="container max-w-3xl">
        <div className="section-header mb-12">
          <span className="section-eyebrow">FAQ</span>
          <h1 className="hero-title text-3xl sm:text-4xl">Frequently asked questions</h1>
          <p className="section-subtitle">
            Clear answers on Planora pricing, annual billing, security, and invoices.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="surface-card overflow-hidden">
                <button
                  type="button"
                  className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left font-display font-bold text-navy-950 hover:bg-[var(--bg-subtle)] transition-colors"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-navy-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-navy-600 leading-relaxed border-t border-[rgba(17,28,51,0.06)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-navy-600 mb-4">Still have a question about plans or billing?</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/pricing" className="btn btn-primary">
              Compare plans
            </Link>
            <Link to="/contact" className="btn btn-secondary">
              Contact support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
