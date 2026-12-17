import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { useToast } from '../context/ToastContext';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { formatCurrency, formatDate, formatDateTime, todayISO } from '../utils';

function DischargeModal({ admission, onClose, onDone }) {
  const toast = useToast();
  // Bills linked to this admission decide whether the patient is clear to leave.
  const bills = useAsync(() => api.get('/bills', { admission: admission._id }));
  const [form, setForm] = useState({ dischargeDate: todayISO(), summary: '' });
  const [allowPending, setAllowPending] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const list = bills.data || [];
  const total = list.reduce((s, b) => s + b.totalAmount, 0);
  const paid = list.reduce((s, b) => s + b.paidAmount, 0);
  const pending = Math.round((total - paid) * 100) / 100;
  const noBill = !bills.loading && !bills.error && list.length === 0;
  const hasDues = pending > 0;
  const needsOverride = noBill || hasDues;
  const admittedDate = new Date(admission.admittedAt).toISOString().slice(0, 10);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.summary.trim()) errs.summary = 'Discharge summary is required';
    if (!form.dischargeDate) errs.dischargeDate = 'Pick the discharge date';
    else if (form.dischargeDate < admittedDate) errs.dischargeDate = 'Cannot be before the admission date';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await api.post(`/admissions/${admission._id}/discharge`, {
        dischargeDate: form.dischargeDate,
        summary: form.summary.trim(),
        allowPending,
      });
      toast.success(`${admission.patient?.name} discharged. Bed ${admission.bed?.bedNumber} is now available.`);
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Discharge patient"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            form="discharge-form"
            disabled={busy || bills.loading || (needsOverride && !allowPending)}
          >
            {busy ? 'Discharging…' : 'Confirm discharge'}
          </button>
        </>
      }
    >
      <form id="discharge-form" className="stack" onSubmit={submit} noValidate>
        <dl className="kv" style={{ margin: 0 }}>
          <dt>Patient</dt>
          <dd>{admission.patient?.name} <span className="uhid">{admission.patient?.uhid}</span></dd>
          <dt>Bed</dt>
          <dd>{admission.bed?.bedNumber} · {admission.bed?.ward}</dd>
          <dt>Admitted</dt>
          <dd>{formatDateTime(admission.admittedAt)} ({admission.daysStayed} day{admission.daysStayed === 1 ? '' : 's'})</dd>
          <dt>Reason</dt>
          <dd>{admission.reason}</dd>
        </dl>

        <div>
          <strong style={{ color: 'var(--navy)' }}>Bill status</strong>
          <div style={{ marginTop: 8 }}>
            {bills.loading ? (
              <Spinner />
            ) : bills.error ? (
              <div className="alert alert-error">{bills.error}</div>
            ) : noBill ? (
              <div className="alert alert-warn">
                <span>
                  No bill has been created for this admission yet. <Link to="/billing">Create a bill</Link> first
                  (estimated room charge so far: {formatCurrency(admission.estimatedRoomCharge)}).
                </span>
              </div>
            ) : (
              <div className={`alert ${hasDues ? 'alert-warn' : 'alert-ok'}`} style={{ flexDirection: 'column', gap: 4 }}>
                <span>
                  Billed {formatCurrency(total)} · Paid {formatCurrency(paid)} ·{' '}
                  <strong>Pending {formatCurrency(pending)}</strong>
                </span>
                <span>
                  {list.map((b) => (
                    <span key={b._id} style={{ marginRight: 8 }}>
                      {b.billNo} <Badge status={b.status} />
                    </span>
                  ))}
                </span>
              </div>
            )}
          </div>

          {needsOverride && !bills.loading && !bills.error && (
            <label className="check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={allowPending} onChange={(e) => setAllowPending(e.target.checked)} />
              <span>
                Discharge anyway ({noBill ? 'no bill generated' : `${formatCurrency(pending)} pending`}). I confirm dues will be followed up.
              </span>
            </label>
          )}
        </div>

        <div className="form-grid">
          <Field label="Discharge date" required error={errors.dischargeDate}>
            <input
              className={`input${errors.dischargeDate ? ' invalid' : ''}`}
              type="date"
              min={admittedDate}
              max={todayISO()}
              value={form.dischargeDate}
              onChange={(e) => setForm((f) => ({ ...f, dischargeDate: e.target.value }))}
            />
          </Field>
          <div />
          <Field label="Discharge summary" required error={errors.summary} full>
            <textarea
              className={`input${errors.summary ? ' invalid' : ''}`}
              rows={4}
              placeholder="Condition at discharge, treatment given, medicines and follow-up advice…"
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

export default function Discharge() {
  const admitted = useAsync(() => api.get('/admissions', { status: 'Admitted' }));
  const history = useAsync(() => api.get('/admissions', { status: 'Discharged' }));
  const [target, setTarget] = useState(null);

  const reloadAll = () => {
    admitted.reload();
    history.reload();
  };

  return (
    <>
      <PageHeader title="Discharge" subtitle="Check the bill, record the summary and release the bed." />
      <ErrorBox message={admitted.error || history.error} onRetry={reloadAll} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-pad" style={{ paddingBottom: 0 }}>
          <div className="card-title">Ready for discharge</div>
        </div>
        {admitted.loading && !admitted.data ? (
          <Spinner />
        ) : !admitted.data?.length ? (
          <Empty title="No admitted patients">Admit a patient from Beds &amp; Admission first.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Patient</th><th>Bed</th><th>Doctor</th><th>Admitted</th><th className="right">Stay</th><th /></tr>
              </thead>
              <tbody>
                {admitted.data.map((a) => (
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
                    <td>{formatDate(a.admittedAt)}</td>
                    <td className="right mono">{a.daysStayed} day{a.daysStayed === 1 ? '' : 's'}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-primary btn-sm" onClick={() => setTarget(a)}>
                          <LogOut size={15} /> Discharge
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

      <div className="card">
        <div className="card-pad" style={{ paddingBottom: 0 }}>
          <div className="card-title">Discharge history</div>
        </div>
        {history.loading && !history.data ? (
          <Spinner />
        ) : !history.data?.length ? (
          <Empty title="No discharges yet">Completed discharges will be listed here.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Patient</th><th>Bed</th><th>Admitted</th><th>Discharged</th><th>Summary</th><th>Status</th></tr>
              </thead>
              <tbody>
                {history.data.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <div className="cell-main">{a.patient?.name}</div>
                      <div className="cell-sub uhid">{a.patient?.uhid}</div>
                    </td>
                    <td>{a.bed?.bedNumber}</td>
                    <td>{formatDate(a.admittedAt)}</td>
                    <td>{formatDate(a.dischargedAt)}</td>
                    <td style={{ maxWidth: 280 }}>{a.dischargeSummary}</td>
                    <td><Badge status="Discharged" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {target && <DischargeModal admission={target} onClose={() => setTarget(null)} onDone={reloadAll} />}
    </>
  );
}
