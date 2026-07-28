import { Link } from 'react-router-dom';
import { Shield, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        <Link to="/" style={styles.brand}>
          <Shield size={20} strokeWidth={2} />
          <span>SafeNet Analytics</span>
        </Link>

        <div style={styles.links}>
          <Link to="/" style={styles.link}>
            Feed
          </Link>
          <Link to="/dashboard" style={styles.link}>
            Dashboard
          </Link>
          {isAdmin && (
            <Link to="/admin" style={styles.link}>
              Admin
            </Link>
          )}

          {isAuthenticated ? (
            <>
              <span style={styles.username}>@{user.username}</span>
              <button onClick={logout} style={styles.logoutBtn}>
                <LogOut size={18} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={styles.link}>
                Login
              </Link>
              <Link to="/register" style={styles.link}>
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

const styles = {
  nav: {
    background: 'var(--header-bg)',
    color: 'white',
    padding: '1rem 0',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    color: 'white',
    textDecoration: 'none',
  },
  links: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
  },
  link: {
    color: 'rgba(255, 255, 255, 0.9)',
    textDecoration: 'none',
    fontWeight: '500',
    fontSize: '14px',
    transition: 'color 0.15s ease',
  },
  username: {
    color: 'white',
    fontWeight: '600',
    fontSize: '14px',
  },
  logoutBtn: {
    background: 'rgba(255, 255, 255, 0.15)',
    color: 'white',
    border: 'none',
    padding: '0.5rem 1rem',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'background 0.15s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
};

export default Navbar;
