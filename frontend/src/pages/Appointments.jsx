import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { useToast } from '../context/ToastContext';
import PatientPicker from '../components/PatientPicker';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { APPOINTMENT_STATUSES, DEPARTMENTS } from '../constants';
import { formatDate, formatTime, todayISO } from '../utils';

function BookModal({ initialPatient, onClose, onSaved }) {
  const toast = useToast();
  const doctors = useAsync(() => api.get('/doctors', { active: true }));
  const [patient, setPatient] = useState(initialPatient || null);
  const [form, setForm] = useState({ department: '', doctor: '', date: todayISO(), time: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const available = (doctors.data || []).filter((d) => !form.department || d.department === form.department);
  const departments = DEPARTMENTS.filter((d) => (doctors.data || []).some((doc) => doc.department === d));

  const bind = (k) => ({
    className: `input${errors[k] ? ' invalid' : ''}`,
    value: form[k],
    onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!patient) errs.patient = 'Select a patient';
    if (!form.department) errs.department = 'Select a department';
    if (!form.doctor) errs.doctor = 'Select a doctor';
    if (!form.date) errs.date = 'Pick a date';
    else if (form.date < todayISO()) errs.date = 'Date cannot be in the past';
    if (!form.time) errs.time = 'Pick a time';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await api.post('/appointments', {
        patient: patient._id,
        doctor: form.doctor,
        department: form.department,
        date: form.date,
        time: form.time,
        reason: form.reason.trim(),
      });
      toast.success('Appointment booked');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Book appointment"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="appt-form" disabled={busy || doctors.loading}>
            {busy ? 'Booking…' : 'Book appointment'}
          </button>
        </>
      }
    >
      <form id="appt-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Patient" required error={errors.patient} full>
          <PatientPicker value={patient} onChange={setPatient} invalid={!!errors.patient} />
        </Field>
        <Field label="Department" required error={errors.department}>
          <select
            className={`input${errors.department ? ' invalid' : ''}`}
            value={form.department}
            onChange={(e) => setForm((f) => ({ ...f, department: e.target.value, doctor: '' }))}
          >
            <option value="">Select…</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Doctor" required error={errors.doctor} hint={!form.department ? 'Choose a department first' : undefined}>
          <select {...bind('doctor')} disabled={!form.department}>
            <option value="">Select…</option>
            {available.map((d) => (
              <option key={d._id} value={d._id}>{d.name}{d.speciality ? ` — ${d.speciality}` : ''}</option>
            ))}
          </select>
        </Field>
        <Field label="Date" required error={errors.date}>
          <input {...bind('date')} type="date" min={todayISO()} />
        </Field>
        <Field label="Time" required error={errors.time}>
          <input {...bind('time')} type="time" />
        </Field>
        <Field label="Reason / symptoms" full>
          <textarea {...bind('reason')} rows={2} placeholder="optional" />
        </Field>
      </form>
    </Modal>
  );
}

export default function Appointments() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const { data, loading, error, reload } = useAsync(() => api.get('/appointments', { status, date }), [status, date]);

  // "Book" buttons elsewhere link here with ?patient=<id> to pre-fill the modal.
  const [booking, setBooking] = useState(null); // null | { patient? }
  const preselect = params.get('patient');
  useEffect(() => {
    if (!preselect) return;
    api
      .get(`/patients/${preselect}`)
      .then((p) => setBooking({ patient: p }))
      .catch(() => setBooking({}))
      .finally(() => setParams({}, { replace: true }));
  }, [preselect, setParams]);

  const updateStatus = async (a, next) => {
    try {
      await api.patch(`/appointments/${a._id}/status`, { status: next });
      toast.success(`Appointment marked ${next}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Appointments" subtitle="Book visits and keep their status up to date.">
        <button className="btn btn-primary" onClick={() => setBooking({})}>
          <Plus size={18} /> Book appointment
        </button>
      </PageHeader>

      <div className="toolbar">
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
        {(status || date) && (
          <button className="btn btn-secondary" onClick={() => { setStatus(''); setDate(''); }}>Clear filters</button>
        )}
      </div>

      <ErrorBox message={error} onRetry={reload} />

      <div className="card">
        {loading && !data ? (
          <Spinner />
        ) : !data?.length ? (
          <Empty title="No appointments found">Book an appointment or adjust the filters.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date &amp; time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Update status</th>
                </tr>
              </thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <div className="cell-main">{formatDate(a.date)}</div>
                      <div className="cell-sub">{formatTime(a.time)}</div>
                    </td>
                    <td>
                      <div className="cell-main">{a.patient?.name}</div>
                      <div className="cell-sub uhid">{a.patient?.uhid}</div>
                    </td>
                    <td>
                      <div>{a.doctor?.name}</div>
                      <div className="cell-sub">{a.department}</div>
                    </td>
                    <td style={{ maxWidth: 220 }}>{a.reason || <span className="cell-sub">—</span>}</td>
                    <td><Badge status={a.status} /></td>
                    <td>
                      <select
                        className="input"
                        style={{ width: 140, padding: '6px 10px' }}
                        value={a.status}
                        onChange={(e) => updateStatus(a, e.target.value)}
                        aria-label={`Update status for ${a.patient?.name}`}
                      >
                        {APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {booking && (
        <BookModal initialPatient={booking.patient} onClose={() => setBooking(null)} onSaved={reload} />
      )}
    </>
  );
}
