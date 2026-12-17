import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Doctors from './pages/Doctors';
import Appointments from './pages/Appointments';
import Beds from './pages/Beds';
import Billing from './pages/Billing';
import Discharge from './pages/Discharge';

function Protected({ children }) {
  const { user, booting } = useAuth();
  if (booting) return <Spinner />;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, booting } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={booting ? <Spinner /> : user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/signup" element={booting ? <Spinner /> : user ? <Navigate to="/" replace /> : <Signup />} />
      <Route
        path="/"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="patients" element={<Patients />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="beds" element={<Beds />} />
        <Route path="billing" element={<Billing />} />
        <Route path="discharge" element={<Discharge />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
