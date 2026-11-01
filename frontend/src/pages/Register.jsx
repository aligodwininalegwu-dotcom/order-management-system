import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordField, { passwordIsStrong } from '../components/PasswordField';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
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
        <h1>Create your account.</h1>
        <p>Join to save your details, track orders, and check out faster.</p>
      </div>

      <div className="auth-form-wrap">
        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Register</h2>
          <label>
            Full Name
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
            />
          </label>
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
          <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" showRules placeholder="Choose a strong password" />
          {error && <p className="error-text" role="alert">{error}</p>}
          <button type="submit" className="btn-accent" disabled={loading || !passwordIsStrong(password)}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
          <p className="auth-switch">
            Already have an account? <Link to="/login">Login here</Link>
          </p>
        </form>
      </div>
    </div>
  );
}