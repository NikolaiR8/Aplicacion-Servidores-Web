import { ApiError } from '../api/httpClient';

const STATUS_LABELS: Record<number, { title: string; hint: string }> = {
  0: {
    title: 'Error de conexión o CORS',
    hint: 'Verifica que la API NestJS esté ejecutándose y que CORS_ORIGINS incluya este origen.',
  },
  400: {
    title: 'Solicitud inválida (400 Bad Request)',
    hint: 'Revisa los campos enviados o las reglas de validación del DTO/negocio.',
  },
  401: {
    title: 'No autenticado (401 Unauthorized)',
    hint: 'Debes iniciar sesión con un token JWT válido para acceder a este recurso.',
  },
  403: {
    title: 'Acceso denegado (403 Forbidden)',
    hint: 'Tu rol o propiedad sobre el recurso no tiene permisos para ejecutar esta acción.',
  },
  404: {
    title: 'Recurso no encontrado (404 Not Found)',
    hint: 'El identificador solicitado no existe en la base de datos o la ruta no está publicada.',
  },
  409: {
    title: 'Conflicto de integridad (409 Conflict)',
    hint: 'Ya existe un registro con los mismos datos únicos.',
  },
  429: {
    title: 'Demasiadas solicitudes (429 Too Many Requests)',
    hint: 'Se superó el límite de peticiones por minuto del rate limiter.',
  },
};

export function ErrorAlert({
  error,
  onDismiss,
}: {
  error: unknown;
  onDismiss?: () => void;
}) {
  if (!error) return null;

  if (error instanceof ApiError) {
    const meta = STATUS_LABELS[error.statusCode] ?? {
      title: `Error HTTP ${error.statusCode}`,
      hint: 'El servidor rechazó la solicitud.',
    };

    return (
      <div className="alert alert-error" role="alert">
        <div className="alert-header">
          <strong>{meta.title}</strong>
          {onDismiss ? (
            <button type="button" className="btn-link" onClick={onDismiss}>
              Cerrar
            </button>
          ) : null}
        </div>
        <p className="alert-hint">{meta.hint}</p>
        <ul className="alert-list">
          {error.messages.map((msg, idx) => (
            <li key={`${idx}-${msg}`}>{msg}</li>
          ))}
        </ul>
        {error.path ? (
          <p className="alert-meta">
            Ruta: <code>{error.path}</code>
            {error.timestamp ? ` · ${error.timestamp}` : ''}
          </p>
        ) : null}
      </div>
    );
  }

  const fallbackMessage =
    error instanceof Error ? error.message : 'Ocurrió un error inesperado.';

  return (
    <div className="alert alert-error" role="alert">
      <div className="alert-header">
        <strong>Error</strong>
        {onDismiss ? (
          <button type="button" className="btn-link" onClick={onDismiss}>
            Cerrar
          </button>
        ) : null}
      </div>
      <p>{fallbackMessage}</p>
    </div>
  );
}
