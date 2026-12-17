import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import { useDebounce } from '../hooks';

/**
 * Search-as-you-type patient selector (by name, phone or UHID).
 * value: selected patient object | null;  onChange(patient | null)
 */
export default function PatientPicker({ value, onChange, disabled, invalid }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const q = useDebounce(text, 300);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    api
      .get('/patients', { search: q })
      .then((list) => !cancelled && setResults(list.slice(0, 8)))
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [q, open]);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  if (value) {
    return (
      <div className="picked">
        <div>
          <span className="cell-main">{value.name}</span>{' '}
          <span className="uhid">{value.uhid}</span>
        </div>
        {!disabled && (
          <button type="button" className="icon-btn" onClick={() => onChange(null)} aria-label="Change patient">
            <X size={16} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="picker" ref={box}>
      <input
        className={`input${invalid ? ' invalid' : ''}`}
        placeholder="Search by name, phone or UHID…"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        autoComplete="off"
      />
      {open && (
        <div className="picker-list">
          {loading && <div className="picker-empty">Searching…</div>}
          {!loading && results.length === 0 && <div className="picker-empty">No patients found</div>}
          {!loading &&
            results.map((p) => (
              <button
                type="button"
                key={p._id}
                className="picker-item"
                onClick={() => {
                  onChange(p);
                  setText('');
                  setOpen(false);
                }}
              >
                <span className="cell-main">{p.name}</span> <span className="uhid">{p.uhid}</span>
                <div className="cell-sub">
                  {p.age} yrs · {p.gender} · {p.phone}
                </div>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
