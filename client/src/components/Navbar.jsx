import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="modern-navbar">
      <div className="navbar-inner">

        <Link to="/" className="navbar-brand">
          <span className="brand-logo">CM</span>
          <span className="brand-name">
            Campus<span>Mart</span>
          </span>
        </Link>

        <nav className="modern-nav-links" aria-label="Main navigation">
          <NavLink to="/" end className="nav-item">
            Browse
          </NavLink>

          {user ? (
            <>
              <NavLink to="/wishlist" className="nav-item">
                Wishlist
              </NavLink>

              <NavLink to="/my-listings" className="nav-item">
                My Listings
              </NavLink>

              <Link to="/sell" className="navbar-post-btn">
                <span>＋</span> Post Item
              </Link>

              <button
                type="button"
                className="navbar-logout"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-item">
                Log in
              </NavLink>

              <Link to="/register" className="navbar-post-btn">
                Get Started <span>→</span>
              </Link>
            </>
          )}
        </nav>

      </div>
    </header>
  );
}