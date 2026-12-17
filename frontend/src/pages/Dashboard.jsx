import { Link } from 'react-router-dom';
import { BedDouble, CalendarDays, Stethoscope, UserRoundCheck, Users, BedSingle } from 'lucide-react';
import { api } from '../api/client';
import { useAsync } from '../hooks';
import { Badge, Empty, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { formatDate, formatTime } from '../utils';

function Stat({ icon: Icon, tone, label, value, sub }) {
  return (
    <div className="card stat">
      <div className={`stat-icon tone-${tone}`}>
        <Icon size={22} />
      </div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const stats = useAsync(() => api.get('/dashboard/stats'));
  const upcoming = useAsync(() => api.get('/appointments', { status: 'Scheduled' }));

  const s = stats.data;
  const totalBeds = s ? s.availableBeds + s.occupiedBeds : 0;
  const occupancy = totalBeds ? Math.round((s.occupiedBeds / totalBeds) * 100) : 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A live snapshot of the hospital." />
      <ErrorBox message={stats.error} onRetry={stats.reload} />

      {!s && stats.loading ? (
        <Spinner />
      ) : (
        s && (
          <>
            <div className="stats">
              <Stat icon={Users} tone="teal" label="Total patients" value={s.patients} />
              <Stat
                icon={CalendarDays}
                tone="blue"
                label="Appointments"
                value={s.appointments}
                sub={`${s.todayAppointments ?? 0} today`}
              />
              <Stat icon={Stethoscope} tone="teal" label="Doctors" value={s.doctors} />
              <Stat icon={UserRoundCheck} tone="amber" label="Admitted patients" value={s.admitted} />
              <Stat icon={BedSingle} tone="green" label="Available beds" value={s.availableBeds} />
              <Stat icon={BedDouble} tone="red" label="Occupied beds" value={s.occupiedBeds} />
            </div>

            <div className="grid-2">
              <div className="card card-pad">
                <div className="card-title">
                  <span>Upcoming appointments</span>
                  <Link to="/appointments" className="btn btn-secondary btn-sm">View all</Link>
                </div>
                {upcoming.loading && !upcoming.data ? (
                  <Spinner />
                ) : !upcoming.data?.length ? (
                  <Empty title="No scheduled appointments">Book one from the Appointments page.</Empty>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>When</th>
                          <th>Patient</th>
                          <th>Doctor</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {upcoming.data.slice(0, 6).map((a) => (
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
                            <td><Badge status={a.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="stack">
                <div className="card card-pad">
                  <div className="card-title">Bed occupancy</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>{occupancy}% occupied</span>
                    <span className="hint">{s.occupiedBeds} of {totalBeds} beds</span>
                  </div>
                  <div className="meter"><span style={{ width: `${occupancy}%` }} /></div>
                </div>
                <div className="card card-pad">
                  <div className="card-title">Patient journey</div>
                  <ol className="steps">
                    <li><Link to="/patients">Register patient (get UHID)</Link></li>
                    <li><Link to="/appointments">Book &amp; update appointment</Link></li>
                    <li><Link to="/beds">Admit &amp; assign a bed</Link></li>
                    <li><Link to="/billing">Create bill &amp; record payment</Link></li>
                    <li><Link to="/discharge">Discharge &amp; free the bed</Link></li>
                  </ol>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </>
  );
}
