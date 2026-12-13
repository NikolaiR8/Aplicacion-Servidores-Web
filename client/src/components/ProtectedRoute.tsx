import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/api';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return (
      <section className="card">
        <p>Validando sesión con la API...</p>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="card">
        <h2>401 · Autenticación requerida</h2>
        <p>
          Esta vista consume endpoints protegidos y requiere un token JWT
          activo.
        </p>
        <Link to="/login" className="btn btn-primary">
          Ir a iniciar sesión
        </Link>
      </section>
    );
  }

  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return (
      <section className="card">
        <h2>403 · Permisos insuficientes</h2>
        <p>
          Tu rol actual (<code>{role}</code>) no tiene autorización para esta
          sección. Roles requeridos: <code>{allowedRoles.join(', ')}</code>.
        </p>
        <Link to="/courses" className="btn btn-secondary">
          Volver a cursos
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
