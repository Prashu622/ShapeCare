// Shared split-screen shell for the Login and Sign-up pages.
export default function AuthLayout({ children }) {
  return (
    <div className="login">
      <section className="login-art">
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
              <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" />
            </svg>
          </div>
          <div className="brand-name">SHAPECARE</div>
        </div>
        <div>
          <h2>From first registration to final discharge, in one place.</h2>
          <p>Patients, appointments, beds, billing and discharge — connected, so nothing falls through the cracks.</p>
        </div>
        <div className="login-points">
          <span>Unique UHID for every patient</span>
          <span>Live bed availability, no double allocation</span>
          <span>Bills with paid and pending balances</span>
        </div>
      </section>
      <section className="login-form-wrap">{children}</section>
    </div>
  );
}
