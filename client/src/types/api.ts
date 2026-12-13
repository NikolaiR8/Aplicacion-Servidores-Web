export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: number;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Course {
  id: number;
  title: string;
  level: CourseLevel | string;
  createdByUserId?: number | null;
  createdBy?: { id: number } | null;
}

export interface CreateCoursePayload {
  title: string;
  level: CourseLevel | string;
}

export interface UpdateCoursePayload {
  title?: string;
  level?: CourseLevel | string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface CoursesQuery {
  level?: string;
  page?: number;
  limit?: number;
  sortBy?: 'id' | 'title' | 'level';
  order?: 'ASC' | 'DESC';
}

export interface Student {
  id: number;
  name: string;
  email: string;
  age: number;
  career: string;
  semester: number;
  isActive: boolean;
}

export interface CreateStudentPayload {
  name: string;
  email: string;
  age: number;
  career: string;
  semester: number;
  isActive?: boolean;
}

export interface StudentsQuery {
  career?: string;
  semester?: string;
  isActive?: string;
}

export interface Enrollment {
  id: number;
  student: Student;
  course: Course;
}

export interface CreateEnrollmentPayload {
  studentId: number;
  courseId: number;
}

export interface EnrollmentsQuery {
  search?: string;
  studentId?: number;
  courseId?: number;
  activeOnly?: 'true' | 'false';
  page?: number;
  limit?: number;
}

export interface ApiErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  path?: string;
  timestamp?: string;
}
