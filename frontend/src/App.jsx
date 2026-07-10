import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import SearchResults from './pages/SearchResults.jsx';
import CenterDetails from './pages/CenterDetails.jsx';
import Booking from './pages/Booking.jsx';
import UserDashboard from './pages/dashboard/UserDashboard.jsx';
import CenterDashboard from './pages/dashboard/CenterDashboard.jsx';
import AdminDashboard from './pages/dashboard/AdminDashboard.jsx';
import Login from './pages/Login.jsx';
import RegisterUser from './pages/RegisterUser.jsx';
import RegisterCenter from './pages/RegisterCenter.jsx';
import { useEffect, useState } from 'react';

function Nav() {
  const nav = useNavigate();
  const loc = useLocation();
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [role, setRole] = useState(() => localStorage.getItem('role') || 'user');
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  useEffect(() => {
    const onStorage = () => {
      setToken(localStorage.getItem('token'));
      setRole(localStorage.getItem('role') || 'user');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('theme', theme);
    } catch {}
  }, [theme]);
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole('user');
    nav('/login');
  };
  const dashPath = role === 'admin' ? '/dashboard/admin' : role === 'center' ? '/dashboard/center' : '/dashboard/user';
  return (
    <header className="topbar light">
      <div className="container topbar-inner">
        <Link to="/" className="brand">
          <strong className="brand-title">
            <span className="brand-ayush">AYUSH</span>
            <span className="brand-dot">•</span>
            <span className="brand-services">Services</span>
          </strong>
        </Link>
        <div className="topbar-right">
          <nav className={`nav ${open ? 'open' : ''}`}>
            {role === 'user' && (
              <Link className={`nav-link${loc.pathname === '/' ? ' active' : ''}`} to="/" onClick={() => setOpen(false)}>Home</Link>
            )}
            {!token && (
              <>
                <Link className="btn btn-outline" to="/register/user" onClick={() => setOpen(false)}>User Register</Link>
                <Link className="btn btn-outline" to="/register/center" onClick={() => setOpen(false)}>Center Register</Link>
                <Link className="btn btn-primary btn-pill" to="/login" onClick={() => setOpen(false)}>Login</Link>
              </>
            )}
            {token && (
              <>
                <Link className={`nav-link${loc.pathname.startsWith('/dashboard') ? ' active' : ''}`} to={dashPath} onClick={() => setOpen(false)}>Dashboard</Link>
                <button className="btn btn-outline" onClick={() => { setOpen(false); logout(); }}>Logout</button>
              </>
            )}
          </nav>
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 4a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1zm0 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8-5a1 1 0 0 1 1 1 1 1 0 0 1-1 1h-2a1 1 0 1 1 0-2h2zM6 12a1 1 0 1 1 0 2H4a1 1 0 1 1 0-2h2zm10.95 5.536a1 1 0 0 1 0 1.414l-1.415 1.414a1 1 0 1 1-1.414-1.414l1.414-1.414a1 1 0 0 1 1.415 0zM7.88 5.05a1 1 0 0 1 0 1.414L6.464 7.88A1 1 0 1 1 5.05 6.465L6.464 5.05A1 1 0 0 1 7.88 5.05zm8.07 0a1 1 0 0 1 1.415 0L18.78 6.465A1 1 0 1 1 17.364 7.88L15.95 6.465a1 1 0 0 1 0-1.414zM7.88 18.95a1 1 0 0 1-1.415 0L5.05 17.536A1 1 0 1 1 6.464 16.12L7.88 17.536a1 1 0 0 1 0 1.414z" fill="currentColor"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 1 0 9.79 9.79z" fill="currentColor"/>
              </svg>
            )}
          </button>
          <button
            className="mobile-toggle"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-pressed={open}
            title="Menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M3 6h18M3 12h18M3 18h18" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/centers/:id" element={<CenterDetails />} />
          <Route path="/book/:id" element={<Booking />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register/user" element={<RegisterUser />} />
          <Route path="/register/center" element={<RegisterCenter />} />
          <Route path="/dashboard/user" element={<UserDashboard />} />
          <Route path="/dashboard/center" element={<CenterDashboard />} />
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
        </Routes>
      </div>
    </>
  );
}
