import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { coursesApi } from '../api/courseHubApi';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import type { Course, CourseLevel } from '../types/api';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [title, setTitle] = useState('');
  const [level, setLevel] = useState<CourseLevel>('beginner');
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await coursesApi.getById(id);
      setCourse(data);
      setTitle(data.title);
      setLevel(data.level as CourseLevel);
    } catch (err) {
      setCourse(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  async function handleUpdate(event: FormEvent) {
    event.preventDefault();
    if (!course) return;
    setError(null);
    setSuccessMessage(null);
    setSaving(true);
    try {
      const updated = await coursesApi.update(course.id, { title, level });
      setCourse(updated);
      setSuccessMessage('Curso actualizado correctamente.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!course) return;
    setError(null);
    setSaving(true);
    try {
      await coursesApi.remove(course.id);
      navigate('/courses');
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  const ownerId = course ? (course.createdByUserId ?? course.createdBy?.id) : null;
  const isOwner = Boolean(user && ownerId && user.id === ownerId);

  return (
    <section className="card">
      <div className="actions-row" style={{ marginBottom: '0.75rem' }}>
        <Link to="/courses" className="btn btn-secondary">
          ← Volver al catálogo
        </Link>
      </div>

      <h1>Detalle del curso #{id}</h1>
      <p className="muted">
        Consulta individual mediante <code>GET /v1/courses/{id}</code>.
      </p>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      {loading ? (
        <p>Cargando detalle...</p>
      ) : course ? (
        <>
          <dl>
            <dt>
              <strong>Título</strong>
            </dt>
            <dd>{course.title}</dd>
            <dt>
              <strong>Nivel</strong>
            </dt>
            <dd>
              <span className="badge">{course.level}</span>
            </dd>
            <dt>
              <strong>Creado por usuario</strong>
            </dt>
            <dd>
              #{ownerId ?? 'No asignado'}{' '}
              {isOwner ? <span className="badge">Tu curso</span> : null}
            </dd>
          </dl>

          <hr />

          <h2>Editar o eliminar curso</h2>
          <p className="muted">
            <code>PATCH /v1/courses/{course.id}</code> requiere{' '}
            <code>admin</code> o ser el <code>teacher</code> propietario.{' '}
            <code>DELETE /v1/courses/{course.id}</code> es exclusivo de{' '}
            <code>admin</code>.
          </p>

          {successMessage ? (
            <div className="alert alert-success" role="status">
              {successMessage}
            </div>
          ) : null}

          <form className="form-grid" onSubmit={handleUpdate} noValidate>
            <div className="field">
              <label htmlFor="edit-course-title">Título</label>
              <input
                id="edit-course-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="edit-course-level">Nivel</label>
              <select
                id="edit-course-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as CourseLevel)}
              >
                <option value="beginner">beginner</option>
                <option value="intermediate">intermediate</option>
                <option value="advanced">advanced</option>
              </select>
            </div>

            <div className="actions-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                Guardar cambios (PATCH)
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={saving}
                onClick={handleDelete}
              >
                Eliminar curso (DELETE{hasRole('admin') ? '' : ' · Admin'})
              </button>
            </div>
          </form>
        </>
      ) : null}
    </section>
  );
}
