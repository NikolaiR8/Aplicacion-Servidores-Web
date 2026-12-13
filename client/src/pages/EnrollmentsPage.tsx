import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { enrollmentsApi } from '../api/courseHubApi';
import { ErrorAlert } from '../components/ErrorAlert';
import type { Enrollment, PaginationMeta } from '../types/api';

export function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);

  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await enrollmentsApi.list({
        search: search || undefined,
        activeOnly: activeOnly ? 'true' : undefined,
        page: 1,
        limit: 20,
      });
      setEnrollments(response.items);
      setMeta(response.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [search, activeOnly]);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  async function handleEnroll(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const created = await enrollmentsApi.create({
        studentId: Number(studentId),
        courseId: Number(courseId),
      });
      setStudentId('');
      setCourseId('');
      setSuccess(
        `Matrícula #${created.id} creada (${created.student.name} → ${created.course.title}).`,
      );
      await loadEnrollments();
    } catch (err) {
      setError(err);
    }
  }

  async function handleCancel(id: number) {
    setError(null);
    setSuccess(null);
    try {
      const res = await enrollmentsApi.remove(id);
      setSuccess(res.message);
      await loadEnrollments();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <section className="card">
        <h1>Matrículas</h1>
        <p className="muted">
          Gestión de matrículas (<code>GET/POST/DELETE /v1/enrollments</code>)
          con validación de estudiante activo, existencia y unicidad.
        </p>

        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void loadEnrollments();
          }}
        >
          <div className="field">
            <label htmlFor="enroll-search">Buscar (estudiante o curso)</label>
            <input
              id="enroll-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ej. NestJS o Ana"
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
            />
            Solo estudiantes activos
          </label>
          <button type="submit" className="btn btn-secondary">
            Buscar
          </button>
        </form>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        {success ? (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        ) : null}

        {loading ? (
          <p>Cargando matrículas...</p>
        ) : enrollments.length === 0 ? (
          <p className="muted">No hay matrículas registradas.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estudiante</th>
                  <th>Curso</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td>
                      #{item.student.id} · {item.student.name}
                    </td>
                    <td>
                      #{item.course.id} · {item.course.title}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleCancel(item.id)}
                      >
                        Cancelar matrícula
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? (
          <p className="muted" style={{ marginTop: '0.75rem' }}>
            Total de matrículas: {meta.total}
          </p>
        ) : null}
      </section>

      <section className="card">
        <h2>Crear matrícula</h2>
        <form className="inline-form" onSubmit={handleEnroll} noValidate>
          <div className="field">
            <label htmlFor="enroll-student-id">ID Estudiante</label>
            <input
              id="enroll-student-id"
              type="number"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="1"
            />
          </div>
          <div className="field">
            <label htmlFor="enroll-course-id">ID Curso</label>
            <input
              id="enroll-course-id"
              type="number"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              placeholder="1"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Matricular
          </button>
        </form>
      </section>
    </>
  );
}
