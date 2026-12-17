import { useEffect, useState } from 'react';
import { BedDouble, Eye, IndianRupee, Plus, Printer, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { useToast } from '../context/ToastContext';
import PatientPicker from '../components/PatientPicker';
import { Badge, Empty, ErrorBox, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { BILL_ITEM_TYPES, PAYMENT_METHODS } from '../constants';
import { formatCurrency, formatDate, formatDateTime } from '../utils';

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

function Totals({ total, paid }) {
  const pending = round2(total - paid);
  return (
    <div className="totals">
      <div><span>Total amount</span><strong className="mono">{formatCurrency(total)}</strong></div>
      <div><span>Paid now</span><strong className="mono">{formatCurrency(paid)}</strong></div>
      <div className="grand">
        <span>Pending balance</span>
        <span className={`mono ${pending > 0 ? 'pending' : ''}`}>{formatCurrency(Math.max(pending, 0))}</span>
      </div>
    </div>
  );
}

/* ---------------- Create bill ---------------- */
function CreateBillModal({ onClose, onSaved }) {
  const toast = useToast();
  const [patient, setPatient] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [admissionId, setAdmissionId] = useState('');
  const [items, setItems] = useState([{ type: 'Consultation', description: '', amount: '' }]);
  const [paid, setPaid] = useState('');
  const [method, setMethod] = useState('Cash');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Load the patient's active admission(s) so room charges can be linked to the stay.
  useEffect(() => {
    setAdmissionId('');
    setAdmissions([]);
    if (!patient) return;
    api
      .get('/admissions', { patient: patient._id, status: 'Admitted' })
      .then((list) => {
        setAdmissions(list);
        if (list.length === 1) setAdmissionId(list[0]._id);
      })
      .catch(() => {});
  }, [patient]);

  const admission = admissions.find((a) => a._id === admissionId);
  const total = round2(items.reduce((s, i) => s + (Number(i.amount) || 0), 0));
  const paidNum = Number(paid) || 0;

  const setItem = (idx, key, value) =>
    setItems((list) => list.map((it, i) => (i === idx ? { ...it, [key]: value } : it)));

  const addRoomCharge = () => {
    if (!admission) return;
    setItems((list) => [
      ...list.filter((i) => i.description || i.amount),
      {
        type: 'Room/Bed',
        description: `Bed ${admission.bed?.bedNumber} (${admission.bed?.type}) × ${admission.daysStayed} day(s) @ ${formatCurrency(admission.bed?.chargePerDay)}`,
        amount: String(admission.estimatedRoomCharge),
      },
    ]);
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!patient) errs.patient = 'Select a patient';
    const filled = items.filter((i) => i.description.trim() || i.amount !== '');
    if (filled.length === 0) errs.items = 'Add at least one charge';
    else if (filled.some((i) => !i.description.trim() || !(Number(i.amount) > 0)))
      errs.items = 'Every charge needs a description and an amount greater than 0';
    if (paidNum < 0) errs.paid = 'Paid amount cannot be negative';
    else if (paidNum > total) errs.paid = 'Paid amount cannot exceed the total';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const bill = await api.post('/bills', {
        patient: patient._id,
        admission: admissionId || null,
        items: filled.map((i) => ({ type: i.type, description: i.description.trim(), amount: Number(i.amount) })),
        paidAmount: paidNum,
        paymentMethod: method,
      });
      toast.success(`Bill ${bill.billNo} created · pending ${formatCurrency(bill.pendingAmount)}`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Create bill"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="bill-form" disabled={busy}>{busy ? 'Saving…' : 'Create bill'}</button>
        </>
      }
    >
      <form id="bill-form" className="stack" onSubmit={submit} noValidate>
        <Field label="Patient" required error={errors.patient}>
          <PatientPicker value={patient} onChange={setPatient} invalid={!!errors.patient} />
        </Field>

        {patient && (
          <Field label="Link to admission" hint="Optional. Link IPD bills so discharge can verify them.">
            <select className="input" value={admissionId} onChange={(e) => setAdmissionId(e.target.value)}>
              <option value="">None (outpatient bill)</option>
              {admissions.map((a) => (
                <option key={a._id} value={a._id}>
                  Bed {a.bed?.bedNumber} · admitted {formatDate(a.admittedAt)} · {a.daysStayed} day(s)
                </option>
              ))}
            </select>
          </Field>
        )}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--navy)' }}>Charges <span className="req">*</span></strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {admission && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={addRoomCharge}>
                  <BedDouble size={15} /> Add room charge ({formatCurrency(admission.estimatedRoomCharge)})
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setItems((l) => [...l, { type: 'Other', description: '', amount: '' }])}
              >
                <Plus size={15} /> Add charge
              </button>
            </div>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {items.map((it, idx) => (
              <div className="item-row" key={idx}>
                <select className="input" value={it.type} onChange={(e) => setItem(idx, 'type', e.target.value)} aria-label="Charge type">
                  {BILL_ITEM_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input
                  className="input desc"
                  placeholder="Description"
                  value={it.description}
                  onChange={(e) => setItem(idx, 'description', e.target.value)}
                />
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="₹ Amount"
                  value={it.amount}
                  onChange={(e) => setItem(idx, 'amount', e.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove charge"
                  disabled={items.length === 1}
                  onClick={() => setItems((l) => l.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          {errors.items && <div className="field-error" style={{ marginTop: 6 }}>{errors.items}</div>}
        </div>

        <div className="form-grid">
          <Field label="Amount paid now (₹)" error={errors.paid}>
            <input
              className={`input${errors.paid ? ' invalid' : ''}`}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label="Payment method">
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
        </div>

        <Totals total={total} paid={paidNum} />
      </form>
    </Modal>
  );
}

/* ---------------- Record payment ---------------- */
function PayModal({ bill, onClose, onSaved }) {
  const toast = useToast();
  const [amount, setAmount] = useState(String(bill.pendingAmount));
  const [method, setMethod] = useState('Cash');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(amount);
    if (!(n > 0)) return setError('Enter an amount greater than 0');
    if (n > bill.pendingAmount) return setError(`Amount cannot exceed the pending balance (${formatCurrency(bill.pendingAmount)})`);
    setError('');
    setBusy(true);
    try {
      const updated = await api.post(`/bills/${bill._id}/payments`, { amount: n, method });
      toast.success(updated.pendingAmount === 0 ? `Bill ${bill.billNo} fully paid` : `Payment recorded · ${formatCurrency(updated.pendingAmount)} still pending`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Record payment · ${bill.billNo}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="pay-form" disabled={busy}>{busy ? 'Saving…' : 'Record payment'}</button>
        </>
      }
    >
      <form id="pay-form" className="stack" onSubmit={submit} noValidate>
        <div className="alert alert-info">
          {bill.patient?.name} · Total {formatCurrency(bill.totalAmount)} · Pending <strong>{formatCurrency(bill.pendingAmount)}</strong>
        </div>
        <div className="form-grid">
          <Field label="Amount (₹)" required error={error}>
            <input className={`input${error ? ' invalid' : ''}`} type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </Field>
          <Field label="Method">
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------- View / print bill ---------------- */
function ViewModal({ bill, onClose }) {
  return (
    <Modal
      title={`Bill ${bill.billNo}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={16} /> Print</button>
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </>
      }
    >
      <div className="stack">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div className="cell-main">SHAPECARE Hospital</div>
            <div className="cell-sub">Billed on {formatDateTime(bill.createdAt)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="cell-main">{bill.patient?.name}</div>
            <div className="cell-sub uhid">{bill.patient?.uhid}</div>
          </div>
        </div>

        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th>Type</th><th>Description</th><th className="right">Amount</th></tr></thead>
            <tbody>
              {bill.items.map((i, idx) => (
                <tr key={idx}>
                  <td>{i.type}</td>
                  <td>{i.description}</td>
                  <td className="right mono">{formatCurrency(i.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="totals">
          <div><span>Total</span><strong className="mono">{formatCurrency(bill.totalAmount)}</strong></div>
          <div><span>Paid</span><strong className="mono">{formatCurrency(bill.paidAmount)}</strong></div>
          <div className="grand">
            <span>Pending <Badge status={bill.status} /></span>
            <span className={`mono ${bill.pendingAmount > 0 ? 'pending' : ''}`}>{formatCurrency(bill.pendingAmount)}</span>
          </div>
        </div>

        {bill.payments?.length > 0 && (
          <div>
            <strong style={{ color: 'var(--navy)' }}>Payment history</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {bill.payments.map((p, i) => (
                <li key={i}>{formatCurrency(p.amount)} via {p.method} · {formatDateTime(p.paidAt)}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---------------- Page ---------------- */
export default function Billing() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useAsync(() => api.get('/bills', { status }), [status]);
  const [modal, setModal] = useState(null); // { type: 'create' | 'pay' | 'view', bill? }

  return (
    <>
      <PageHeader title="Billing" subtitle="Create bills and track paid and pending amounts.">
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
          <Plus size={18} /> Create bill
        </button>
      </PageHeader>

      <div className="toolbar">
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All bills</option>
          <option>Unpaid</option>
          <option>Partial</option>
          <option>Paid</option>
        </select>
      </div>

      <ErrorBox message={error} onRetry={reload} />

      <div className="card">
        {loading && !data ? (
          <Spinner />
        ) : !data?.length ? (
          <Empty title="No bills found">Create a bill for consultation, room or other charges.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Patient</th>
                  <th className="right">Total</th>
                  <th className="right">Paid</th>
                  <th className="right">Pending</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <div className="cell-main">{b.billNo}</div>
                      <div className="cell-sub">{formatDate(b.createdAt)}</div>
                    </td>
                    <td>
                      <div className="cell-main">{b.patient?.name}</div>
                      <div className="cell-sub uhid">{b.patient?.uhid}</div>
                    </td>
                    <td className="right mono">{formatCurrency(b.totalAmount)}</td>
                    <td className="right mono">{formatCurrency(b.paidAmount)}</td>
                    <td className="right mono" style={{ color: b.pendingAmount > 0 ? 'var(--red)' : undefined, fontWeight: 700 }}>
                      {formatCurrency(b.pendingAmount)}
                    </td>
                    <td><Badge status={b.status} /></td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => setModal({ type: 'view', bill: b })}>
                          <Eye size={15} /> View
                        </button>
                        {b.pendingAmount > 0 && (
                          <button className="btn btn-primary btn-sm" onClick={() => setModal({ type: 'pay', bill: b })}>
                            <IndianRupee size={15} /> Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === 'create' && <CreateBillModal onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.type === 'pay' && <PayModal bill={modal.bill} onClose={() => setModal(null)} onSaved={reload} />}
      {modal?.type === 'view' && <ViewModal bill={modal.bill} onClose={() => setModal(null)} />}
    </>
  );
}
