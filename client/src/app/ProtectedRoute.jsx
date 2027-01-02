import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from '../components/common/States.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading, loggingOut } = useAuth();
  const location = useLocation();
  // While logging out, hold this route instead of redirecting to /login: the
  // navigate('/') transition may commit after user becomes null, and this
  // interim render must not trip the redirect below.
  if (loading || loggingOut) {
    return (
      <main className="page">
        <Loading label="Checking your session…" />
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
