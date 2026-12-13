import { useState } from 'react';
import { authApi, coursesApi, studentsApi, systemApi } from '../api/courseHubApi';
import { ApiError } from '../api/httpClient';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';

export function DiagnosticsPage() {
  const { isAuthenticated, role } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);

  async function runCheck(label: string, fn: () => Promise<unknown>) {
    setError(null);
    setLastResult(null);
    try {
      const data = await fn();
      setLastResult(`${label}: respuesta 2xx → ${JSON.stringify(data)}`);
    } catch (err) {
      setError(err);
      if (err instanceof ApiError) {
        setLastResult(
          `${label}: HTTP ${err.statusCode} recibido correctamente desde la API.`,
        );
      }
    }
  }

  return (
    <section className="card">
      <h1>Verificación de Contrato y Errores HTTP</h1>
      <p className="muted">
        Permite comprobar en vivo las respuestas de la API y la gestión
        centralizada de errores <code>400</code>, <code>401</code>,{' '}
        <code>403</code> y <code>404</code> desde el cliente HTTP.
      </p>

      <div className="actions-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => runCheck('Estado API', () => systemApi.welcome())}
        >
          Probar 200 (GET /v1/welcome)
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            runCheck('Validación DTO (400)', () =>
              coursesApi.create({ title: '', level: 'invalid_level' }),
            )
          }
        >
          Probar 400 (DTO inválido)
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            runCheck('Sin token JWT (401)', () => authApi.meWithoutAuth())
          }
        >
          Probar 401 (Sin JWT)
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            runCheck('Permiso por rol (403)', () =>
              studentsApi.create({
                name: 'Test',
                email: 'test@uleam.edu.ec',
                age: 20,
                career: 'TI',
                semester: 7,
              }),
            )
          }
        >
          Probar 403 (Rol insuficiente / sin admin)
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            runCheck('Recurso inexistente (404)', () =>
              coursesApi.getById(999999),
            )
          }
        >
          Probar 404 (Curso #999999)
        </button>
      </div>

      <p className="muted">
        Sesión actual:{' '}
        {isAuthenticated ? (
          <>
            autenticado con rol <code>{role}</code> (nota: si pruebas 400 con
            sesión de estudiante, el guard de rol devolverá 403 antes del DTO;
            con sesión de docente/admin devolverá 400).
          </>
        ) : (
          'invitado sin JWT (400 y 403 requieren sesión activa para pasar AuthGuard y llegar a ValidationPipe o RolesGuard).'
        )}
      </p>

      {lastResult ? (
        <div className="alert alert-warning" role="status">
          {lastResult}
        </div>
      ) : null}

      <ErrorAlert error={error} onDismiss={() => setError(null)} />
    </section>
  );
}
