import { Link } from 'react-router-dom';
import BrandMark from '../ui/BrandMark.jsx';

export default function Footer() {
  return (
    <footer className="site-footer" id="footer">
      <div className="container">
        <div className="grid gap-10 md:grid-cols-4 pb-10 border-b border-[rgba(17,28,51,0.08)]">
          <div className="md:col-span-1">
            <Link to="/" className="brand mb-3">
              <BrandMark size={24} />
              <span>Planora</span>
            </Link>
            <p className="text-sm text-navy-600 leading-relaxed max-w-xs">
              Predictable SaaS subscription, billing, and product operations management for modern
              engineering and product teams.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-500 mb-3">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-navy-600">
              <li>
                <Link to="/features" className="hover:text-navy-950 transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-navy-950 transition-colors">
                  Pricing Plans
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-navy-950 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-500 mb-3">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-navy-600">
              <li>
                <Link to="/about" className="hover:text-navy-950 transition-colors">
                  About Planora
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-navy-950 transition-colors">
                  Contact Sales
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-500 mb-3">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-navy-600">
              <li>
                <Link to="/login" className="hover:text-navy-950 transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-navy-950 transition-colors">
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-navy-500">
          <p>&copy; {new Date().getFullYear()} Planora Technologies. All rights reserved.</p>
          <p>Transparent INR billing &middot; GST-ready invoices &middot; Test-mode payment workflows</p>
        </div>
      </div>
    </footer>
  );
}
