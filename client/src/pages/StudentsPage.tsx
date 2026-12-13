import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { studentsApi } from '../api/courseHubApi';
import { ErrorAlert } from '../components/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import type { Student } from '../types/api';

export function StudentsPage() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin');

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [careerFilter, setCareerFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('20');
  const [career, setCareer] = useState('Tecnologías de la Información');
  const [semester, setSemester] = useState('7');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await studentsApi.list({
        career: careerFilter || undefined,
        isActive: activeFilter || undefined,
      });
      setStudents(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [careerFilter, activeFilter]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const created = await studentsApi.create({
        name,
        email,
        age: Number(age),
        career,
        semester: Number(semester),
      });
      setName('');
      setEmail('');
      setSuccess(`Estudiante "${created.name}" registrado con ID #${created.id}.`);
      await loadStudents();
    } catch (err) {
      setError(err);
    }
  }

  async function handleToggleStatus(student: Student) {
    setError(null);
    setSuccess(null);
    try {
      const updated = await studentsApi.changeStatus(student.id, !student.isActive);
      setSuccess(
        `Estado de "${updated.name}" cambiado a ${updated.isActive ? 'activo' : 'inactivo'}.`,
      );
      await loadStudents();
    } catch (err) {
      setError(err);
    }
  }

  async function handleDelete(student: Student) {
    setError(null);
    setSuccess(null);
    try {
      const res = await studentsApi.remove(student.id);
      setSuccess(res.message);
      await loadStudents();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <section className="card">
        <h1>Estudiantes</h1>
        <p className="muted">
          Listado protegido (<code>GET /v1/students</code>) para{' '}
          <code>admin</code> y <code>teacher</code>. Escritura exclusiva de{' '}
          <code>admin</code>.
        </p>

        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void loadStudents();
          }}
        >
          <div className="field">
            <label htmlFor="student-career-filter">Carrera</label>
            <input
              id="student-career-filter"
              type="text"
              placeholder="Ej. Tecnologías de la Información"
              value={careerFilter}
              onChange={(e) => setCareerFilter(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="student-active-filter">Estado</label>
            <select
              id="student-active-filter"
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
          <button type="submit" className="btn btn-secondary">
            Filtrar
          </button>
        </form>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        {success ? (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        ) : null}

        {loading ? (
          <p>Cargando estudiantes...</p>
        ) : students.length === 0 ? (
          <p className="muted">No hay estudiantes registrados.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Carrera</th>
                  <th>Semestre</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>#{student.id}</td>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.career}</td>
                    <td>{student.semester}</td>
                    <td>
                      <span className="badge">
                        {student.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="actions-row">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleToggleStatus(student)}
                        title={isAdmin ? 'Cambiar estado' : 'Solo admin (probará 403)'}
                      >
                        {student.isActive ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDelete(student)}
                        title={isAdmin ? 'Eliminar activo' : 'Solo admin (probará 403)'}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Registrar estudiante (solo admin)</h2>
        {!isAdmin ? (
          <p className="muted">
            Tu rol actual es <code>teacher</code>; si envías el formulario se
            mostrará el rechazo <code>403 Forbidden</code> de la API.
          </p>
        ) : null}

        <form className="inline-form" onSubmit={handleCreate} noValidate>
          <div className="field">
            <label htmlFor="st-name">Nombre</label>
            <input
              id="st-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="María López"
            />
          </div>
          <div className="field">
            <label htmlFor="st-email">Correo</label>
            <input
              id="st-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maria@uleam.edu.ec"
            />
          </div>
          <div className="field" style={{ width: '90px' }}>
            <label htmlFor="st-age">Edad</label>
            <input
              id="st-age"
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="st-career">Carrera</label>
            <input
              id="st-career"
              value={career}
              onChange={(e) => setCareer(e.target.value)}
            />
          </div>
          <div className="field" style={{ width: '100px' }}>
            <label htmlFor="st-semester">Semestre</label>
            <input
              id="st-semester"
              type="number"
              min={1}
              max={10}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Registrar
          </button>
        </form>
      </section>
    </>
  );
}
