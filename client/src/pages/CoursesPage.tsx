import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { coursesApi } from '../api/courseHubApi';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import type { Course, CourseLevel, PaginationMeta } from '../types/api';

export function CoursesPage() {
  const { hasRole, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [levelFilter, setLevelFilter] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'title' | 'level'>('id');
  const [order, setOrder] = useState<'ASC' | 'DESC'>('ASC');
  const [page, setPage] = useState(1);

  const [newTitle, setNewTitle] = useState('');
  const [newLevel, setNewLevel] = useState<CourseLevel>('beginner');
  const [creating, setCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const [lookupId, setLookupId] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await coursesApi.list({
        level: levelFilter || undefined,
        sortBy,
        order,
        page,
        limit: 10,
      });
      setCourses(response.items);
      setMeta(response.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [levelFilter, sortBy, order, page]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  async function handleCreateCourse(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setCreateSuccess(null);
    setCreating(true);
    try {
      const created = await coursesApi.create({
        title: newTitle,
        level: newLevel,
      });
      setNewTitle('');
      setCreateSuccess(
        `Curso "${created.title}" creado con ID #${created.id}.`,
      );
      await loadCourses();
    } catch (err) {
      setError(err);
    } finally {
      setCreating(false);
    }
  }

  function handleLookupSubmit(event: FormEvent) {
    event.preventDefault();
    if (!lookupId.trim()) return;
    navigate(`/courses/${encodeURIComponent(lookupId.trim())}`);
  }

  const canCreate = hasRole('admin', 'teacher');

  return (
    <>
      <section className="card">
        <div className="alert-header">
          <div>
            <h1>Catálogo de Cursos</h1>
            <p className="muted">
              Colección pública consumida desde <code>GET /v1/courses</code>.
            </p>
          </div>
          <form className="inline-form" onSubmit={handleLookupSubmit}>
            <div className="field">
              <label htmlFor="lookup-course-id">Ir a detalle por ID</label>
              <input
                id="lookup-course-id"
                type="number"
                min={1}
                placeholder="Ej. 1 o 9999"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary">
              Ver detalle
            </button>
          </form>
        </div>

        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            void loadCourses();
          }}
        >
          <div className="field">
            <label htmlFor="filter-level">Nivel</label>
            <select
              id="filter-level"
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="beginner">beginner</option>
              <option value="intermediate">intermediate</option>
              <option value="advanced">advanced</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-sort">Ordenar por</label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'id' | 'title' | 'level')
              }
            >
              <option value="id">id</option>
              <option value="title">title</option>
              <option value="level">level</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-order">Dirección</label>
            <select
              id="filter-order"
              value={order}
              onChange={(e) => setOrder(e.target.value as 'ASC' | 'DESC')}
            >
              <option value="ASC">ASC</option>
              <option value="DESC">DESC</option>
            </select>
          </div>

          <button type="submit" className="btn btn-secondary">
            Actualizar
          </button>
        </form>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        {loading ? (
          <p>Cargando cursos...</p>
        ) : courses.length === 0 ? (
          <p className="muted">No hay cursos registrados con esos filtros.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Título</th>
                  <th>Nivel</th>
                  <th>Propietario</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const ownerId =
                    course.createdByUserId ?? course.createdBy?.id ?? '-';
                  return (
                    <tr key={course.id}>
                      <td>#{course.id}</td>
                      <td>{course.title}</td>
                      <td>
                        <span className="badge">{course.level}</span>
                      </td>
                      <td>Usuario #{ownerId}</td>
                      <td>
                        <Link to={`/courses/${course.id}`}>Ver detalle</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta ? (
          <div className="actions-row" style={{ marginTop: '0.85rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Anterior
            </button>
            <span className="muted" style={{ alignSelf: 'center' }}>
              Página {meta.page} de {Math.max(1, meta.totalPages)} (Total:{' '}
              {meta.total})
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </button>
          </div>
        ) : null}
      </section>

      <section className="card">
        <h2>Crear curso (operación de escritura)</h2>
        {!isAuthenticated ? (
          <p className="muted">
            Inicia sesión como <code>admin</code> o <code>teacher</code> para
            crear cursos (<code>POST /v1/courses</code>). Si intentas enviar sin
            sesión, la API responderá <code>401</code>.
          </p>
        ) : !canCreate ? (
          <p className="muted">
            Tu rol actual es <code>student</code>. Puedes intentar enviar el
            formulario para verificar la respuesta real{' '}
            <code>403 Forbidden</code> del servidor.
          </p>
        ) : (
          <p className="muted">
            Tu rol permite crear cursos en <code>POST /v1/courses</code>.
          </p>
        )}

        {createSuccess ? (
          <div className="alert alert-success" role="status">
            {createSuccess}
          </div>
        ) : null}

        <form className="inline-form" onSubmit={handleCreateCourse} noValidate>
          <div className="field" style={{ minWidth: '240px' }}>
            <label htmlFor="new-course-title">Título del curso</label>
            <input
              id="new-course-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Arquitectura Web con NestJS"
            />
          </div>

          <div className="field">
            <label htmlFor="new-course-level">Nivel</label>
            <select
              id="new-course-level"
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value as CourseLevel)}
            >
              <option value="beginner">beginner</option>
              <option value="intermediate">intermediate</option>
              <option value="advanced">advanced</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={creating}
          >
            {creating ? 'Guardando...' : 'Crear curso'}
          </button>
        </form>
      </section>
    </>
  );
}
