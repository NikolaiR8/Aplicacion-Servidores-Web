import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/courses');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h1>Iniciar sesión</h1>
        <p className="muted">
          Autentícate con <code>POST /v1/auth/login</code> para conservar tu
          sesión JWT y operar según tu rol.
        </p>

        {isAuthenticated && user ? (
          <div className="alert alert-success">
            Ya tienes una sesión activa como <strong>{user.email}</strong> (
            <code>{user.role}</code>).{' '}
            <Link to="/courses">Ir a cursos</Link>
          </div>
        ) : null}

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ana@example.com"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
              required
            />
          </div>

          <div className="actions-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Ingresando...' : 'Ingresar'}
            </button>
            <Link to="/register" className="btn btn-secondary">
              Crear cuenta estudiante
            </Link>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Permisos por rol</h2>
        <ul>
          <li>
            <strong>admin</strong>: gestión completa de cursos, estudiantes,
            matrículas y cambio de roles.
          </li>
          <li>
            <strong>teacher</strong>: crear cursos, editar únicamente sus propios
            cursos, consultar estudiantes y gestionar matrículas.
          </li>
          <li>
            <strong>student</strong>: consulta pública de cursos y detalle;
            operaciones de escritura administrativa devuelven{' '}
            <code>403 Forbidden</code>.
          </li>
        </ul>
        <p className="muted">
          Si se definió <code>DEMO_SEED_PASSWORD</code> en el entorno, las
          cuentas de prueba son <code>admin@coursehub.local</code>,{' '}
          <code>teacher@coursehub.local</code> y{' '}
          <code>student@coursehub.local</code>.
        </p>
      </section>
    </div>
  );
}
