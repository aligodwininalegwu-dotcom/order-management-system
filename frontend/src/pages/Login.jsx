import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordField from '../components/PasswordField';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <span className="auth-panel-brand">Online Store</span>
        <h1>Welcome back.</h1>
        <p>Sign in to track your orders and check out faster.</p>
      </div>

      <div className="auth-form-wrap">
        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Login</h2>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
          {error && <p className="error-text" role="alert">{error}</p>}
          <button type="submit" className="btn-accent" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
          <p className="auth-switch">
            <Link to="/forgot-password">Forgot password?</Link>
          </p>
          <p className="auth-switch">
            No account? <Link to="/register">Register here</Link>
          </p>
        </form>
      </div>
    </div>
  );
}