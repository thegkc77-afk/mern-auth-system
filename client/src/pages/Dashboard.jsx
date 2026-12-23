import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadUser() {
      // no token at all -> straight back to login
      if (!localStorage.getItem('token')) {
        navigate('/login');
        return;
      }

      try {
        // this call is protected: the server checks the JWT
        const data = await request('/api/users/me');
        setUser(data.user);
      } catch (err) {
        // 401 means missing / invalid / expired token
        localStorage.removeItem('token');
        navigate('/login', { state: { message: err.message } });
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [navigate]);

  async function handleLogout() {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      // even if the call fails, drop the token locally
    }
    localStorage.removeItem('token');
    navigate('/login');
  }

  if (loading) {
    return (
      <div className="page">
        <div className="card">
          <p className="muted">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card">
        <h1>Dashboard</h1>
        <p className="muted">You are logged in.</p>

        {user && (
          <div className="info">
            <div className="row">
              <span>Name</span>
              <strong>{user.name}</strong>
            </div>
            <div className="row">
              <span>Email</span>
              <strong>{user.email}</strong>
            </div>
            <div className="row">
              <span>User ID</span>
              <strong className="mono">{user._id}</strong>
            </div>
            <div className="row">
              <span>Joined</span>
              <strong>{new Date(user.createdAt).toLocaleString()}</strong>
            </div>
          </div>
        )}

        <button className="secondary" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </div>
  );
}
