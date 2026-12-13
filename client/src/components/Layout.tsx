import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getApiBaseUrl } from '../api/httpClient';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, role, isAuthenticated, isLoading, sessionNotice, clearSessionNotice, logout, hasRole } =
    useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/courses" className="brand">
            CourseHub <span className="brand-tag">Etapa 4</span>
          </Link>

          <nav className="nav-links" aria-label="Navegación principal">
            <NavLink to="/courses">Cursos</NavLink>
            {hasRole('admin', 'teacher') ? (
              <>
                <NavLink to="/students">Estudiantes</NavLink>
                <NavLink to="/enrollments">Matrículas</NavLink>
              </>
            ) : null}
            <NavLink to="/diagnostics">Errores HTTP</NavLink>
            {isAuthenticated ? (
              <NavLink to="/profile">Mi Sesión</NavLink>
            ) : (
              <>
                <NavLink to="/login">Iniciar Sesión</NavLink>
                <NavLink to="/register">Registro</NavLink>
              </>
            )}
          </nav>

          <div className="session-box">
            {isLoading ? (
              <span className="badge">Verificando sesión...</span>
            ) : isAuthenticated && user ? (
              <>
                <span className="session-user">
                  {user.email}{' '}
                  <span className={`badge badge-${role}`}>{role}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleLogout}
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <span className="badge">Invitado (sin JWT)</span>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {sessionNotice ? (
          <div className="alert alert-warning" role="status">
            <div className="alert-header">
              <strong>Aviso de sesión</strong>
              <button
                type="button"
                className="btn-link"
                onClick={clearSessionNotice}
              >
                Cerrar
              </button>
            </div>
            <p>{sessionNotice}</p>
          </div>
        ) : null}

        <Outlet />
      </main>

      <footer className="footer">
        <span>
          API conectada: <code>{getApiBaseUrl()}</code>
        </span>
        <span>
          Swagger:{' '}
          <a
            href={`${getApiBaseUrl()}/api/docs`}
            target="_blank"
            rel="noreferrer"
          >
            {getApiBaseUrl()}/api/docs
          </a>
        </span>
      </footer>
    </div>
  );
}
