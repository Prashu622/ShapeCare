import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { DEMO_CREDENTIALS } from '../constants';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(form.username.trim(), form.password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <form className="login-box stack" onSubmit={submit} noValidate>
        <div>
          <h1>Welcome back</h1>
          <p className="hint" style={{ fontSize: 14, marginTop: 4 }}>Sign in to the SHAPECARE console.</p>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <Field label="Username">
          <input
            className="input"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            autoComplete="username"
            autoFocus
          />
        </Field>
        <Field label="Password">
          <input
            className="input"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="current-password"
          />
        </Field>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="hint" style={{ textAlign: 'center', fontSize: 14 }}>
          New to SHAPECARE? <Link to="/signup"><strong>Create an account</strong></Link>
        </p>

        <div className="demo-box">
          <strong>Authorized Personnel Only</strong>
          <div style={{ marginTop: 4 }}>
            This console is intended for authorized personnel only. Unauthorized access is strictly prohibited and may result in legal consequences.
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 8 }}
            //onClick={() => setForm(DEMO_CREDENTIALS)}//
          >
            View Privacy Policy
          </button>
        </div> 
      </form>
    </AuthLayout>
  );
}
