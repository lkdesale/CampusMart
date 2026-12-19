import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      await login(form);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration">
        <span className="auth-decoration-circle circle-one" />
        <span className="auth-decoration-circle circle-two" />

        <div className="auth-brand-content">
          <span className="hero-eyebrow">WELCOME TO CAMPUSMART</span>

          <h2>
            Your campus.
            <br />
            Your community.
            <br />
            <span>Your marketplace.</span>
          </h2>

          <p>
            Discover affordable finds, give your pre-loved
            things a new home and make campus life better.
          </p>

          <div className="auth-highlight">
            <span>✳</span>
            <p>Buy smart. Sell easy. Waste less.</p>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-form-heading">
            <span className="form-step">YOUR CAMPUS MARKETPLACE</span>
            <h1>Welcome back.</h1>
            <p>Log in to continue exploring CampusMart.</p>
          </div>

          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}

          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
          </label>

          <button className="btn auth-submit" disabled={busy}>
            {busy ? 'Logging in...' : 'Log in to CampusMart →'}
          </button>

          <div className="auth-switch">
            <span>New to CampusMart?</span>
            <Link to="/register">Create an account</Link>
          </div>

          <Link to="/" className="auth-back-link">
            ← Back to marketplace
          </Link>
        </form>
      </div>
    </div>
  );
}