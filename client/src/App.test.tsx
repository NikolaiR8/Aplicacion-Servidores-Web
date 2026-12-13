import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { AuthProvider } from './context/AuthContext';

describe('CourseHub Web Client integration flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('restores persisted session via GET /v1/auth/me and displays user role', async () => {
    window.localStorage.setItem(
      'coursehub_session',
      JSON.stringify({
        accessToken: 'stored-jwt',
        user: {
          id: 2,
          email: 'teacher@coursehub.local',
          role: 'teacher',
          createdAt: '2026-12-13T00:00:00.000Z',
        },
      }),
    );

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/v1/auth/me')) {
        return new Response(
          JSON.stringify({
            id: 2,
            email: 'teacher@coursehub.local',
            role: 'teacher',
            createdAt: '2026-12-13T00:00:00.000Z',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/v1/courses')) {
        return new Response(
          JSON.stringify({
            items: [
              { id: 1, title: 'NestJS Avanzado', level: 'advanced', createdByUserId: 2 },
            ],
            meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/courses']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('NestJS Avanzado')).toBeInTheDocument();
    expect(screen.getByText(/teacher@coursehub\.local/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Estudiantes' })).toBeInTheDocument();
  });

  it('allows login, preserves session, and shows comprehensible 403/404 errors', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/v1/auth/login') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            accessToken: 'fresh-student-jwt',
            user: {
              id: 5,
              email: 'student@coursehub.local',
              role: 'student',
              createdAt: '2026-12-13T00:00:00.000Z',
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/v1/courses/999999')) {
        return new Response(
          JSON.stringify({
            statusCode: 404,
            message: 'Course 999999 not found',
            path: '/v1/courses/999999',
          }),
          { status: 404, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/v1/courses') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            statusCode: 403,
            message: 'El rol no puede crear cursos.',
            path: '/v1/courses',
          }),
          { status: 403, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/v1/courses')) {
        return new Response(
          JSON.stringify({
            items: [{ id: 1, title: 'Curso Base', level: 'beginner', createdByUserId: 1 }],
            meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 200 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'student@coursehub.local' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Curso Base')).toBeInTheDocument();
    expect(window.localStorage.getItem('coursehub_session')).toContain('fresh-student-jwt');

    fireEvent.click(screen.getByRole('button', { name: 'Crear curso' }));
    expect(await screen.findByText(/403 Forbidden/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Errores HTTP' }));
    fireEvent.click(screen.getByRole('button', { name: /Probar 404/i }));
    await waitFor(() => {
      expect(screen.getByText(/404 Not Found/i)).toBeInTheDocument();
    });
  });
});
