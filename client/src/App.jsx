import { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function readJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error(
      'The API returned a non-JSON response. Check that the API URL points to the backend server.'
    );
  }

  return response.json();
}

const DEMO_ACTIVITY = [
  {
    title: 'Credential check',
    detail: 'Bcrypt salted hash verification',
    badge: 'Passed',
  },
  {
    title: 'Session token',
    detail: 'Signed JWT · 1h expiration window',
    badge: 'Active',
  },
  {
    title: 'Workspace route',
    detail: 'GET /api/auth/me · Bearer guard',
    badge: 'Verified',
  },
];

const AUTH_CAPABILITIES = [
  {
    step: '01',
    title: 'Email & Password Sign-up',
    description:
      'Normalizes email addresses, checks for existing accounts, and hashes passwords with bcrypt before saving.',
  },
  {
    step: '02',
    title: 'Token-Based Sign-in',
    description:
      'Verifies credentials and issues a signed JSON Web Token with a one-hour lifetime for stateless API access.',
  },
  {
    step: '03',
    title: 'Protected Dashboard',
    description:
      'Fetches your live account profile from the API with your Bearer token and logs out automatically on invalid sessions.',
  },
];

function Home({ token, onLogout }) {
  const isSignedIn = Boolean(token);

  return (
    <main className="home-page">
      <header className="dashboard-header home-header">
        <Link className="dashboard-brand" to="/">
          <span className="brand-mark small" aria-hidden="true">A</span>
          <span>Account space</span>
        </Link>

        <nav className="home-nav" aria-label="Primary navigation">
          {isSignedIn ? (
            <>
              <Link className="nav-link" to="/dashboard">Dashboard</Link>
              <button className="secondary-button" type="button" onClick={onLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link className="nav-link" to="/login">Sign in</Link>
              <Link className="primary-button nav-cta" to="/register">Create account</Link>
            </>
          )}
        </nav>
      </header>

      <section className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow">USER AUTHENTICATION PORTAL</p>
          <h1>Secure account access, built for everyday sign-in.</h1>
          <p className="hero-description">
            Register with your email, sign in to receive a verified session token, and view your
            protected account workspace with automatic session validation.
          </p>

          <div className="hero-actions">
            {isSignedIn ? (
              <>
                <Link className="primary-button hero-button" to="/dashboard">
                  Go to dashboard
                </Link>
                <button className="secondary-button hero-button" type="button" onClick={onLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="primary-button hero-button" to="/register">
                  Create your account
                </Link>
                <Link className="secondary-button hero-button" to="/login">
                  Sign in to workspace
                </Link>
              </>
            )}
          </div>

          <ul className="hero-highlights">
            <li>8–72 byte password policy</li>
            <li>1-hour JWT sessions</li>
            <li>Protected account route</li>
          </ul>
        </div>

        <aside className="demo-panel" aria-label="Sample workspace preview">
          <div className="demo-panel-header">
            <div>
              <p className="profile-label">SAMPLE WORKSPACE PREVIEW</p>
              <p className="demo-panel-title">Account session overview</p>
            </div>
            <span className={`status-pill ${isSignedIn ? 'live' : ''}`}>
              {isSignedIn ? 'Signed in' : 'Demo preview'}
            </span>
          </div>

          <div className="demo-user-row">
            <div className="avatar demo-avatar" aria-hidden="true">M</div>
            <div>
              <p className="demo-user-email">maya.lin@company.dev</p>
              <p className="demo-user-meta">ID: 6760a4f9c812e40019b3d210 · Member since Dec 2026</p>
            </div>
          </div>

          <div className="demo-metrics">
            <div>
              <p className="profile-label">AUTH METHOD</p>
              <p className="profile-value">Email + Password</p>
            </div>
            <div>
              <p className="profile-label">SESSION TTL</p>
              <p className="profile-value">60 minutes</p>
            </div>
            <div>
              <p className="profile-label">ACCESS LEVEL</p>
              <p className="profile-value">Verified User</p>
            </div>
          </div>

          <div className="demo-activity-list">
            {DEMO_ACTIVITY.map((item) => (
              <div className="demo-activity-item" key={item.title}>
                <div>
                  <p className="demo-activity-title">{item.title}</p>
                  <p className="demo-activity-detail">{item.detail}</p>
                </div>
                <span className="activity-badge">{item.badge}</span>
              </div>
            ))}
          </div>

          <p className="demo-footnote">
            {isSignedIn
              ? 'You already have an active token stored in this browser.'
              : 'Sample account data shown above. Create an account to test a live session.'}
          </p>
        </aside>
      </section>

      <section className="features-section" aria-label="Authentication workflow">
        <div className="section-heading">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>Everything needed for reliable authentication</h2>
        </div>

        <div className="features-grid">
          {AUTH_CAPABILITIES.map((feature) => (
            <article className="feature-card" key={feature.step}>
              <span className="feature-step">{feature.step}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <p>Account space · Email &amp; JWT authentication workspace</p>
        <div className="home-footer-links">
          <Link to="/login">Sign in</Link>
          <Link to="/register">Register</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>
      </footer>
    </main>
  );
}

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AuthForm({ isRegister, onLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (isRegister && password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/${isRegister ? 'register' : 'login'}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
        }
      );
      const data = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || 'Could not complete your request.');
      }

      if (isRegister) {
        navigate('/login', {
          replace: true,
          state: { message: 'Your account has been created. Please sign in.' },
        });
      } else {
        onLogin(data.token);
        navigate('/dashboard', { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand-mark" to="/" aria-label="Back to home">A</Link>
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-description">
          {isRegister
            ? 'Sign up with your email to get started.'
            : 'Sign in to continue to your dashboard.'}
        </p>

        {location.state?.message && (
          <p className="success-message" role="status">{location.state.message}</p>
        )}
        {error && <p className="error-message" role="alert">{error}</p>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            </>
          )}

          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            minLength={isRegister ? 8 : undefined}
            required
          />

          {isRegister && (
            <>
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </>
          )}

          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="switch-auth">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </main>
  );
}

function Dashboard({ token, onLogout }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await readJsonResponse(response);

        if (response.status === 401) {
          onLogout();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || 'Could not load your account.');
        }

        if (isMounted) {
          setUser(data.user);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      isMounted = false;
    };
  }, [token, onLogout]);

  if (isLoading) {
    return <main className="dashboard-page"><p className="loading">Loading your account...</p></main>;
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="dashboard-brand" to="/dashboard">
          <span className="brand-mark small" aria-hidden="true">A</span>
          <span>Account space</span>
        </Link>
        <button className="secondary-button" type="button" onClick={onLogout}>
          Log out
        </button>
      </header>

      <section className="dashboard-content">
        <p className="eyebrow">YOUR DASHBOARD</p>
        <h1>Your account</h1>
        <p className="dashboard-description">
          You are signed in. Your account information is below.
        </p>

        {error && <p className="error-message" role="alert">{error}</p>}

        {user && (
          <div className="profile-card">
            <div className="avatar" aria-hidden="true">
              {user.email.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="profile-label">EMAIL ADDRESS</p>
              <p className="profile-value">{user.email}</p>
            </div>
            <div className="profile-divider" />
            <div>
              <p className="profile-label">ACCOUNT ID</p>
              <p className="profile-value account-id">{user.id}</p>
            </div>
            <div className="profile-divider" />
            <div>
              <p className="profile-label">MEMBER SINCE</p>
              <p className="profile-value">
                {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  const handleLogin = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Home token={token} onLogout={handleLogout} />}
        />
        <Route
          path="/login"
          element={
            token
              ? <Navigate to="/dashboard" replace />
              : <AuthForm isRegister={false} onLogin={handleLogin} />
          }
        />
        <Route
          path="/register"
          element={
            token
              ? <Navigate to="/dashboard" replace />
              : <AuthForm isRegister onLogin={handleLogin} />
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute token={token}>
              <Dashboard token={token} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
