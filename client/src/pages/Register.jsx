import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((prev) => ({
      ...prev,
      [key]: e.target.value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page register-page">
      <div className="auth-decoration">
        <span className="auth-decoration-circle circle-one" />
        <span className="auth-decoration-circle circle-two" />

        <div className="auth-brand-content">
          <span className="hero-eyebrow">
            BE PART OF SOMETHING SMARTER
          </span>

          <h2>
            Good things
            <br />
            deserve a
            <br />
            <span>second home.</span>
          </h2>

          <p>
            Join your campus community. Discover great deals,
            sell what you no longer need and make student life
            a little easier.
          </p>

          <div className="auth-highlight">
            <span>✳</span>
            <p>One campus. Endless possibilities.</p>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <form className="auth-form register-form" onSubmit={submit}>
          <div className="auth-form-heading">
            <span className="form-step">
              START YOUR CAMPUSMART JOURNEY
            </span>

            <h1>Create your account.</h1>

            <p>
              A few details and you're part of the community.
            </p>
          </div>

          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}

          <label>
            Full name
            <input
              type="text"
              required
              autoComplete="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={set('name')}
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={set('email')}
            />
          </label>

          <label>
            Phone number
            <span className="optional-label">
              Optional · Visible to logged-in buyers
            </span>

            <input
              type="tel"
              autoComplete="tel"
              placeholder="Enter your phone number"
              value={form.phone}
              onChange={set('phone')}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={set('password')}
            />

            <span className="field-hint">
              Use at least 6 characters.
            </span>
          </label>

          <button className="btn auth-submit" disabled={busy}>
            {busy
              ? 'Creating account...'
              : 'Create my account →'}
          </button>

          <div className="auth-switch">
            <span>Already have an account?</span>
            <Link to="/login">Log in</Link>
          </div>

          <Link to="/" className="auth-back-link">
            ← Back to marketplace
          </Link>
        </form>
      </div>
    </div>
  );
}