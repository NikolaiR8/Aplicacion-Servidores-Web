import { apiRequest } from './httpClient';
import type {
  Course,
  CoursesQuery,
  CreateCoursePayload,
  CreateEnrollmentPayload,
  CreateStudentPayload,
  Enrollment,
  EnrollmentsQuery,
  LoginPayload,
  LoginResponse,
  PaginatedResponse,
  RegisterPayload,
  Student,
  StudentsQuery,
  UpdateCoursePayload,
  User,
  UserRole,
} from '../types/api';

export const systemApi = {
  health: () => apiRequest<string>('/v1/', { skipAuth: true }),
  welcome: () => apiRequest<{ message: string }>('/v1/welcome', { skipAuth: true }),
};

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<LoginResponse>('/v1/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),
  register: (payload: RegisterPayload) =>
    apiRequest<User>('/v1/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),
  me: (token?: string | null) =>
    apiRequest<User>('/v1/auth/me', {
      token,
    }),
  meWithoutAuth: () =>
    apiRequest<User>('/v1/auth/me', {
      skipAuth: true,
    }),
};

export const coursesApi = {
  list: (query?: CoursesQuery) =>
    apiRequest<PaginatedResponse<Course>>('/v1/courses', {
      query: query as Record<string, string | number | undefined>,
    }),
  getById: (id: number | string) => apiRequest<Course>(`/v1/courses/${id}`),
  create: (payload: CreateCoursePayload) =>
    apiRequest<Course>('/v1/courses', {
      method: 'POST',
      body: payload,
    }),
  update: (id: number, payload: UpdateCoursePayload) =>
    apiRequest<Course>(`/v1/courses/${id}`, {
      method: 'PATCH',
      body: payload,
    }),
  remove: (id: number) =>
    apiRequest<Course>(`/v1/courses/${id}`, {
      method: 'DELETE',
    }),
};

export const studentsApi = {
  list: (query?: StudentsQuery) =>
    apiRequest<Student[]>('/v1/students', {
      query: query as Record<string, string | undefined>,
    }),
  getById: (id: number) => apiRequest<Student>(`/v1/students/${id}`),
  create: (payload: CreateStudentPayload) =>
    apiRequest<Student>('/v1/students', {
      method: 'POST',
      body: payload,
    }),
  changeStatus: (id: number, isActive: boolean) =>
    apiRequest<Student>(`/v1/students/${id}/status`, {
      method: 'PATCH',
      body: { isActive },
    }),
  remove: (id: number) =>
    apiRequest<{ message: string }>(`/v1/students/${id}`, {
      method: 'DELETE',
    }),
};

export const enrollmentsApi = {
  list: (query?: EnrollmentsQuery) =>
    apiRequest<PaginatedResponse<Enrollment>>('/v1/enrollments', {
      query: query as Record<string, string | number | undefined>,
    }),
  create: (payload: CreateEnrollmentPayload) =>
    apiRequest<Enrollment>('/v1/enrollments', {
      method: 'POST',
      body: payload,
    }),
  remove: (id: number) =>
    apiRequest<{ message: string }>(`/v1/enrollments/${id}`, {
      method: 'DELETE',
    }),
};

export const usersApi = {
  setRole: (id: number, role: UserRole) =>
    apiRequest<User>(`/v1/users/${id}/role`, {
      method: 'PATCH',
      body: { role },
    }),
};
