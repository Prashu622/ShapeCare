import { useState } from 'react';
import { BedDouble, Plus, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import PatientPicker from '../components/PatientPicker';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { BED_TYPES } from '../constants';
import { formatCurrency, formatDateTime } from '../utils';

function AdmitModal({ beds, presetBed, onClose, onSaved }) {
  const toast = useToast();
  const doctors = useAsync(() => api.get('/doctors', { active: true }));
  const [patient, setPatient] = useState(null);
  const [form, setForm] = useState({ doctor: '', bed: presetBed?._id || '', reason: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const freeBeds = beds.filter((b) => b.status === 'Available');

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!patient) errs.patient = 'Select a patient';
    if (!form.doctor) errs.doctor = 'Select the attending doctor';
    if (!form.bed) errs.bed = 'Select an available bed';
    if (!form.reason.trim()) errs.reason = 'Enter the reason / diagnosis';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await api.post('/admissions', {
        patient: patient._id,
        doctor: form.doctor,
        bed: form.bed,
        reason: form.reason.trim(),
      });
      const bed = beds.find((b) => b._id === form.bed);
      toast.success(`${patient.name} admitted to bed ${bed?.bedNumber}`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      onSaved(); // bed list may have changed (e.g. someone else took the bed) — refresh it
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Admit patient"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="admit-form" disabled={busy}>
            {busy ? 'Admitting…' : 'Admit patient'}
          </button>
        </>
      }
    >
      {freeBeds.length === 0 && (
        <div className="alert alert-warn" style={{ marginBottom: 14 }}>No beds are available right now.</div>
      )}
      <form id="admit-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Patient" required error={errors.patient} full>
          <PatientPicker value={patient} onChange={setPatient} invalid={!!errors.patient} />
        </Field>
        <Field label="Attending doctor" required error={errors.doctor}>
          <select
            className={`input${errors.doctor ? ' invalid' : ''}`}
            value={form.doctor}
            onChange={(e) => setForm((f) => ({ ...f, doctor: e.target.value }))}
          >
            <option value="">Select…</option>
            {(doctors.data || []).map((d) => (
              <option key={d._id} value={d._id}>{d.name} — {d.department}</option>
            ))}
          </select>
        </Field>
        <Field label="Bed" required error={errors.bed}>
          <select
            className={`input${errors.bed ? ' invalid' : ''}`}
            value={form.bed}
            onChange={(e) => setForm((f) => ({ ...f, bed: e.target.value }))}
          >
            <option value="">Select an available bed…</option>
            {freeBeds.map((b) => (
              <option key={b._id} value={b._id}>
                {b.bedNumber} · {b.ward} · {b.type} · {formatCurrency(b.chargePerDay)}/day
              </option>
            ))}
          </select>
        </Field>
        <Field label="Reason / diagnosis" required error={errors.reason} full>
          <textarea
            className={`input${errors.reason ? ' invalid' : ''}`}
            rows={2}
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
          />
        </Field>
      </form>
    </Modal>
  );
}

function BedModal({ onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ bedNumber: '', ward: '', type: 'General', chargePerDay: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const bind = (k) => ({
    className: `input${errors[k] ? ' invalid' : ''}`,
    value: form[k],
    onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.bedNumber.trim()) errs.bedNumber = 'Bed number is required';
    if (!form.ward.trim()) errs.ward = 'Ward is required';
    if (form.chargePerDay === '' || Number(form.chargePerDay) < 0) errs.chargePerDay = 'Enter the daily charge';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.post('/beds', {
        bedNumber: form.bedNumber.trim().toUpperCase(),
        ward: form.ward.trim(),
        type: form.type,
        chargePerDay: Number(form.chargePerDay),
      });
      toast.success('Bed added');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Add bed"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="bed-form" disabled={busy}>{busy ? 'Saving…' : 'Add bed'}</button>
        </>
      }
    >
      <form id="bed-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Bed number" required error={errors.bedNumber}>
          <input {...bind('bedNumber')} placeholder="e.g. G-101" autoFocus />
        </Field>
        <Field label="Ward" required error={errors.ward}>
          <input {...bind('ward')} placeholder="e.g. General Ward" />
        </Field>
        <Field label="Bed type">
          <select {...bind('type')}>{BED_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Charge per day (₹)" required error={errors.chargePerDay}>
          <input {...bind('chargePerDay')} type="number" min="0" inputMode="decimal" />
        </Field>
      </form>
    </Modal>
  );
}

export default function Beds() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin'; // only admins can add beds
  const beds = useAsync(() => api.get('/beds'));
  const admissions = useAsync(() => api.get('/admissions', { status: 'Admitted' }));
  const [modal, setModal] = useState(null); // { type: 'admit', bed? } | { type: 'bed' }

  const reloadAll = () => {
    beds.reload();
    admissions.reload();
  };

  const list = beds.data || [];
  const available = list.filter((b) => b.status === 'Available').length;
  const wards = [...new Set(list.map((b) => b.ward))];

  return (
    <>
      <PageHeader title="Beds & Admission" subtitle="See bed availability and admit patients.">
        {isAdmin && (
          <button className="btn btn-secondary" onClick={() => setModal({ type: 'bed' })}>
            <Plus size={18} /> Add bed
          </button>
        )}
        <button className="btn btn-primary" onClick={() => setModal({ type: 'admit' })}>
          <UserPlus size={18} /> Admit patient
        </button>
      </PageHeader>

      <ErrorBox message={beds.error || admissions.error} onRetry={reloadAll} />

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="card-title">
          <span>Bed board</span>
          <span style={{ display: 'flex', gap: 8 }}>
            <Badge status="Available" /> <span className="hint">{available}</span>
            <Badge status="Occupied" /> <span className="hint">{list.length - available}</span>
          </span>
        </div>

        {beds.loading && !beds.data ? (
          <Spinner />
        ) : list.length === 0 ? (
          <Empty title="No beds configured">Add beds to start admitting patients.</Empty>
        ) : (
          wards.map((ward) => (
            <div key={ward}>
              <div className="ward-title"><BedDouble size={18} /> {ward}</div>
              <div className="bed-grid">
                {list.filter((b) => b.ward === ward).map((b) => {
                  const isFree = b.status === 'Available';
                  const Tag = isFree ? 'button' : 'div';
                  return (
                    <Tag
                      key={b._id}
                      className={`bed ${isFree ? 'available' : 'occupied'}`}
                      {...(isFree
                        ? { type: 'button', onClick: () => setModal({ type: 'admit', bed: b }), title: 'Click to admit a patient here' }
                        : {})}
                    >
                      <div className="bed-no">
                        {b.bedNumber}
                        <Badge status={b.status} />
                      </div>
                      <div className="bed-meta">{b.type} · {formatCurrency(b.chargePerDay)}/day</div>
                      {!isFree && <div className="bed-patient">{b.currentPatient?.name || 'Occupied'}</div>}
                    </Tag>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <div className="card-pad" style={{ paddingBottom: 0 }}>
          <div className="card-title">Currently admitted</div>
        </div>
        {admissions.loading && !admissions.data ? (
          <Spinner />
        ) : !admissions.data?.length ? (
          <Empty title="No admitted patients">Admitted patients will appear here.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Bed</th>
                  <th>Doctor</th>
                  <th>Admitted on</th>
                  <th>Reason</th>
                  <th className="right">Stay</th>
                </tr>
              </thead>
              <tbody>
                {admissions.data.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <div className="cell-main">{a.patient?.name}</div>
                      <div className="cell-sub uhid">{a.patient?.uhid}</div>
                    </td>
                    <td>
                      <div className="cell-main">{a.bed?.bedNumber}</div>
                      <div className="cell-sub">{a.bed?.ward}</div>
                    </td>
                    <td>{a.doctor?.name}</td>
                    <td>{formatDateTime(a.admittedAt)}</td>
                    <td style={{ maxWidth: 220 }}>{a.reason}</td>
                    <td className="right mono">{a.daysStayed} day{a.daysStayed === 1 ? '' : 's'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === 'admit' && (
        <AdmitModal beds={list} presetBed={modal.bed} onClose={() => setModal(null)} onSaved={reloadAll} />
      )}
      {modal?.type === 'bed' && <BedModal onClose={() => setModal(null)} onSaved={reloadAll} />}
    </>
  );
}
