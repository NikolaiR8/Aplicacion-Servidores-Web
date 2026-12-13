import { useState, type FormEvent } from 'react';
import { usersApi } from '../api/courseHubApi';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/api';

export function ProfilePage() {
  const { user, refreshProfile, hasRole } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [targetUserId, setTargetUserId] = useState('');
  const [targetRole, setTargetRole] = useState<UserRole>('teacher');

  async function handleRefresh() {
    setError(null);
    setStatusMessage(null);
    try {
      const profile = await refreshProfile();
      setStatusMessage(
        `Perfil validado en vivo con GET /v1/auth/me (${profile.email}, rol: ${profile.role}).`,
      );
    } catch (err) {
      setError(err);
    }
  }

  async function handleRoleChange(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);
    try {
      const updated = await usersApi.setRole(Number(targetUserId), targetRole);
      setStatusMessage(
        `Rol de usuario #${updated.id} (${updated.email}) actualizado a "${updated.role}".`,
      );
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h1>Mi Sesión (Context API)</h1>
        <p className="muted">
          Estado persistido de autenticación y rol sincronizado con{' '}
          <code>GET /v1/auth/me</code>.
        </p>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        {statusMessage ? (
          <div className="alert alert-success" role="status">
            {statusMessage}
          </div>
        ) : null}

        {user ? (
          <dl>
            <dt>
              <strong>ID de usuario</strong>
            </dt>
            <dd>#{user.id}</dd>
            <dt>
              <strong>Correo</strong>
            </dt>
            <dd>{user.email}</dd>
            <dt>
              <strong>Rol</strong>
            </dt>
            <dd>
              <span className={`badge badge-${user.role}`}>{user.role}</span>
            </dd>
            <dt>
              <strong>Fecha de registro</strong>
            </dt>
            <dd>{new Date(user.createdAt).toLocaleString()}</dd>
          </dl>
        ) : null}

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleRefresh}
        >
          Verificar sesión con GET /v1/auth/me
        </button>
      </section>

      <section className="card">
        <h2>Cambiar rol de usuario (solo admin)</h2>
        <p className="muted">
          Consume <code>PATCH /v1/users/:id/role</code>. Si no eres{' '}
          <code>admin</code>, la API responderá <code>403 Forbidden</code>.
        </p>
        {!hasRole('admin') ? (
          <p className="muted">
            Rol actual: <code>{user?.role}</code>.
          </p>
        ) : null}

        <form className="form-grid" onSubmit={handleRoleChange} noValidate>
          <div className="field">
            <label htmlFor="role-user-id">ID de usuario</label>
            <input
              id="role-user-id"
              type="number"
              min={1}
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="2"
            />
          </div>
          <div className="field">
            <label htmlFor="role-select">Nuevo rol</label>
            <select
              id="role-select"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as UserRole)}
            >
              <option value="student">student</option>
              <option value="teacher">teacher</option>
              <option value="admin">admin</option>
            </select>
          </div>
          <button type="submit" className="btn btn-secondary">
            Actualizar rol
          </button>
        </form>
      </section>
    </div>
  );
}
