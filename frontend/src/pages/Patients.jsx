import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Pencil, Plus, Search } from 'lucide-react';
import { api } from '../api/client';
import { useAsync, useDebounce } from '../hooks';
import { useToast } from '../context/ToastContext';
import { Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { BLOOD_GROUPS, GENDERS } from '../constants';
import { formatDate, isValidEmail, isValidPhone } from '../utils';

const EMPTY = { name: '', age: '', gender: '', phone: '', email: '', bloodGroup: '', address: '' };

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Name is required';
  const age = Number(f.age);
  if (f.age === '' || !Number.isInteger(age) || age < 0 || age > 120) e.age = 'Enter an age between 0 and 120';
  if (!f.gender) e.gender = 'Select a gender';
  if (!isValidPhone(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (!isValidEmail(f.email)) e.email = 'Enter a valid email address';
  return e;
}

function PatientModal({ patient, onClose, onSaved }) {
  const toast = useToast();
  const navigate = useNavigate();
  const editing = Boolean(patient?._id);
  const [form, setForm] = useState(editing ? { ...EMPTY, ...patient, age: String(patient.age) } : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const bind = (k) => ({
    className: `input${errors[k] ? ' invalid' : ''}`,
    value: form[k] ?? '',
    onChange: set(k),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const payload = {
      name: form.name.trim(),
      age: Number(form.age),
      gender: form.gender,
      phone: form.phone.trim(),
      email: form.email?.trim() || '',
      bloodGroup: form.bloodGroup || '',
      address: form.address?.trim() || '',
    };
    try {
      if (editing) {
        await api.put(`/patients/${patient._id}`, payload);
        toast.success('Patient details updated');
        onSaved();
        onClose();
      } else {
        const res = await api.post('/patients', payload);
        toast.success(`Patient registered. UHID: ${res.uhid}`);
        setCreated(res);
        onSaved();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <Modal
        title="Patient registered"
        onClose={onClose}
        footer={
          <>
            <button className="btn btn-secondary" onClick={onClose}>Done</button>
            <button className="btn btn-primary" onClick={() => navigate(`/appointments?patient=${created._id}`)}>
              <CalendarPlus size={16} /> Book appointment
            </button>
          </>
        }
      >
        <div className="uhid-card">
          <div className="hint">Unique Patient ID (UHID)</div>
          <div className="big">{created.uhid}</div>
          <div className="cell-main">{created.name}</div>
          <div className="cell-sub">{created.age} yrs · {created.gender} · {created.phone}</div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={editing ? `Edit patient · ${patient.uhid}` : 'Register new patient'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} type="button">Cancel</button>
          <button className="btn btn-primary" form="patient-form" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Register patient'}
          </button>
        </>
      }
    >
      <form id="patient-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" required error={errors.name} full>
          <input {...bind('name')} autoFocus placeholder="e.g. Rahul Verma" />
        </Field>
        <Field label="Age" required error={errors.age}>
          <input {...bind('age')} type="number" min="0" max="120" inputMode="numeric" />
        </Field>
        <Field label="Gender" required error={errors.gender}>
          <select {...bind('gender')}>
            <option value="">Select…</option>
            {GENDERS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input {...bind('phone')} type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile" />
        </Field>
        <Field label="Email" error={errors.email}>
          <input {...bind('email')} type="email" placeholder="optional" />
        </Field>
        <Field label="Blood group">
          <select {...bind('bloodGroup')}>
            <option value="">Unknown</option>
            {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Address" full>
          <textarea {...bind('address')} rows={2} />
        </Field>
      </form>
    </Modal>
  );
}

export default function Patients() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const { data, loading, error, reload } = useAsync(() => api.get('/patients', { search: q }), [q]);
  const [modal, setModal] = useState(null); // null | {} (new) | patient (edit)

  return (
    <>
      <PageHeader title="Patients" subtitle="Register, search and update patient records.">
        <button className="btn btn-primary" onClick={() => setModal({})}>
          <Plus size={18} /> Register patient
        </button>
      </PageHeader>

      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            className="input"
            placeholder="Search by name, phone or UHID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      <div className="card">
        {loading && !data ? (
          <Spinner />
        ) : !data?.length ? (
          <Empty title={q ? 'No matching patients' : 'No patients yet'}>
            {q ? 'Try a different name, phone number or UHID.' : 'Register your first patient to get started.'}
          </Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>UHID</th>
                  <th>Patient</th>
                  <th>Contact</th>
                  <th>Blood</th>
                  <th>Registered</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p._id}>
                    <td className="uhid">{p.uhid}</td>
                    <td>
                      <div className="cell-main">{p.name}</div>
                      <div className="cell-sub">{p.age} yrs · {p.gender}</div>
                    </td>
                    <td>
                      <div>{p.phone}</div>
                      <div className="cell-sub">{p.email || '—'}</div>
                    </td>
                    <td>{p.bloodGroup || '—'}</td>
                    <td>{formatDate(p.createdAt)}</td>
                    <td>
                      <div className="actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/appointments?patient=${p._id}`)}
                        >
                          <CalendarPlus size={15} /> Book
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal(p)}>
                          <Pencil size={15} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && <PatientModal patient={modal} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
