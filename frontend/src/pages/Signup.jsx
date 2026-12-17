import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { Field } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const EMPTY = { name: '', username: '', password: '', confirm: '' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your full name';
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(f.username.trim()))
    e.username = '3–20 characters: letters, numbers or underscore';
  if (f.password.length < 8 || !/[a-zA-Z]/.test(f.password) || !/\d/.test(f.password))
    e.password = 'At least 8 characters with a letter and a number';
  if (f.confirm !== f.password) e.confirm = 'Passwords do not match';
  return e;
}

export default function Signup() {
  const { register } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const bind = (k, extra = {}) => ({
    className: `input${errors[k] ? ' invalid' : ''}`,
    value: form[k],
    onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
    ...extra,
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      // On success the AuthContext stores the session and the router redirects to the dashboard.
      await register({ name: form.name.trim(), username: form.username.trim(), password: form.password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <form className="login-box stack" onSubmit={submit} noValidate>
        <div>
          <h1>Create your account</h1>
          <p className="hint" style={{ fontSize: 14, marginTop: 4 }}>
            Staff accounts can manage patients, appointments, admissions, billing and discharge.
          </p>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <Field label="Full name" error={errors.name}>
          <input {...bind('name', { autoComplete: 'name', autoFocus: true })} />
        </Field>
        <Field label="Username" error={errors.username}>
          <input {...bind('username', { autoComplete: 'username' })} />
        </Field>
        <Field label="Password" error={errors.password} hint="Minimum 8 characters, with a letter and a number.">
          <input {...bind('password', { type: 'password', autoComplete: 'new-password' })} />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <input {...bind('confirm', { type: 'password', autoComplete: 'new-password' })} />
        </Field>

        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>

        <p className="hint" style={{ textAlign: 'center', fontSize: 14 }}>
          Already have an account? <Link to="/login"><strong>Sign in</strong></Link>
        </p>
      </form>
    </AuthLayout>
  );
}
