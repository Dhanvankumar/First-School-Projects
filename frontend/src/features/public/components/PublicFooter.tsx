import { Mail, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { BrandMark } from '@/components/common/BrandMark'
import { APP_URL, PRIMARY_NAV, SITE_URL } from '../data/nav'

/** Footer shared by every public page. Styling lives in globals.css (.public-footer). */
export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="public-footer-contact">
        <p className="public-footer-heading">Get in touch</p>
        <h2>Arun Sir Ganga Ghaat</h2>
        <div className="public-footer-details">
          <Link to="/about">
            <span className="public-footer-icon"><MapPin size={18} aria-hidden /></span>
            NIT Ghat, Patna, Bihar - 800006
          </Link>
          <Link to="/about">
            <span className="public-footer-icon"><MapPin size={18} aria-hidden /></span>
            Gandhi Maidan, Gate 2, Patna
          </Link>
          <a href={SITE_URL} target="_blank" rel="noreferrer">
            <span className="public-footer-icon"><Mail size={18} aria-hidden /></span>
            arunsirgangaghat.org
          </a>
        </div>
      </div>

      <div className="public-footer-actions">
        <BrandMark className="public-footer-mark" />
        <p>Learning with purpose, inspired by the Ganga</p>
        <div className="public-footer-buttons">
          <a href={APP_URL} target="_blank" rel="noreferrer" className="public-footer-button">Explore app</a>
          <Link to="/contact" className="public-footer-button">Ask a question</Link>
        </div>
        <div className="public-footer-social" aria-label="Social media platforms">
          <a className="public-footer-social-instagram" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="url(#instagram-gradient)" strokeWidth="2" aria-hidden="true">
              <defs>
                <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#dce6f4" />
                  <stop offset="50%" stopColor="#aebccd" />
                  <stop offset="100%" stopColor="#526176" />
                </linearGradient>
              </defs>
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.75" fill="#aebccd" stroke="none" />
            </svg>
          </a>
          <a className="public-footer-social-facebook" href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4z" />
            </svg>
          </a>
          <a className="public-footer-social-youtube" href="https://www.youtube.com/watch?v=f7BBiBO32yg" target="_blank" rel="noreferrer" aria-label="YouTube">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
            </svg>
          </a>
        </div>
      </div>

      <div className="public-footer-bottom">
        <span className="public-copyright">© {new Date().getFullYear()} Arun Sir Ganga Ghaat</span>
        <nav className="public-footer-links" aria-label="Footer navigation">
          {PRIMARY_NAV.filter((item) => item.to !== '/schools').map(({ to, label }) => (
            <Link key={to} to={to}>{label}</Link>
          ))}
        </nav>
        <Link to="/login">Admin</Link>
      </div>
    </footer>
  )
}
