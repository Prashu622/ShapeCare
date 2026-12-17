import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { DEPARTMENTS } from '../constants';
import { formatCurrency, isValidEmail, isValidPhone } from '../utils';

const EMPTY = { name: '', department: '', speciality: '', phone: '', email: '', consultationFee: '', isActive: true };

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Name is required';
  if (!f.department) e.department = 'Select a department';
  if (!isValidPhone(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (!isValidEmail(f.email)) e.email = 'Enter a valid email address';
  if (f.consultationFee !== '' && (Number.isNaN(Number(f.consultationFee)) || Number(f.consultationFee) < 0))
    e.consultationFee = 'Fee cannot be negative';
  return e;
}

function DoctorModal({ doctor, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(doctor?._id);
  const [form, setForm] = useState(
    editing ? { ...EMPTY, ...doctor, consultationFee: String(doctor.consultationFee ?? '') } : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const bind = (k) => ({
    className: `input${errors[k] ? ' invalid' : ''}`,
    value: form[k] ?? '',
    onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      department: form.department,
      speciality: form.speciality?.trim() || '',
      phone: form.phone.trim(),
      email: form.email?.trim() || '',
      consultationFee: Number(form.consultationFee) || 0,
      isActive: form.isActive,
    };
    try {
      if (editing) await api.put(`/doctors/${doctor._id}`, payload);
      else await api.post('/doctors', payload);
      toast.success(editing ? 'Doctor updated' : 'Doctor added');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={editing ? 'Edit doctor' : 'Add doctor'}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="doctor-form" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add doctor'}
          </button>
        </>
      }
    >
      <form id="doctor-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" required error={errors.name} full>
          <input {...bind('name')} autoFocus placeholder="e.g. Dr. Anita Sharma" />
        </Field>
        <Field label="Department" required error={errors.department}>
          <select {...bind('department')}>
            <option value="">Select…</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Speciality">
          <input {...bind('speciality')} placeholder="e.g. Interventional Cardiology" />
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input {...bind('phone')} type="tel" inputMode="numeric" maxLength={10} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input {...bind('email')} type="email" />
        </Field>
        <Field label="Consultation fee (₹)" error={errors.consultationFee}>
          <input {...bind('consultationFee')} type="number" min="0" inputMode="decimal" />
        </Field>
        <Field label="Status">
          <select
            className="input"
            value={form.isActive ? 'active' : 'inactive'}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.value === 'active' }))}
          >
            <option value="active">Active (available for booking)</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </form>
    </Modal>
  );
}

export default function Doctors() {
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin'; // staff accounts can view doctors but not manage them
  const [dept, setDept] = useState('');
  const { data, loading, error, reload } = useAsync(() => api.get('/doctors', { department: dept }), [dept]);
  const [modal, setModal] = useState(null);

  const toggle = async (d) => {
    try {
      await api.put(`/doctors/${d._id}`, { ...d, isActive: !d.isActive });
      toast.success(`${d.name} marked ${d.isActive ? 'inactive' : 'active'}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle={isAdmin ? 'Manage doctors, departments and contact details.' : 'Doctors and departments (admins can edit).'}
      >
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <Plus size={18} /> Add doctor
          </button>
        )}
      </PageHeader>

      <div className="toolbar">
        <select className="input" value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      <div className="card">
        {loading && !data ? (
          <Spinner />
        ) : !data?.length ? (
          <Empty title="No doctors found">Add a doctor to start booking appointments.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Contact</th>
                  <th className="right">Fee</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <div className="cell-main">{d.name}</div>
                      <div className="cell-sub">{d.speciality || '—'}</div>
                    </td>
                    <td>{d.department}</td>
                    <td>
                      <div>{d.phone}</div>
                      <div className="cell-sub">{d.email || '—'}</div>
                    </td>
                    <td className="right mono">{formatCurrency(d.consultationFee)}</td>
                    <td><Badge status={d.isActive ? 'Active' : 'Inactive'} /></td>
                    <td>
                      {isAdmin && (
                        <div className="actions">
                          <button className="btn btn-secondary btn-sm" onClick={() => setModal(d)}>
                            <Pencil size={15} /> Edit
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={() => toggle(d)}>
                            {d.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && <DoctorModal doctor={modal} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
