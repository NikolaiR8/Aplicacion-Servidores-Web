BEGIN;

CREATE TYPE users_role_enum AS ENUM ('admin', 'teacher', 'student');

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR NOT NULL UNIQUE,
  password_hash VARCHAR NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  role users_role_enum NOT NULL DEFAULT 'student'
);

CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  title VARCHAR NOT NULL,
  level VARCHAR NOT NULL,
  "createdByUserId" INTEGER,
  CONSTRAINT courses_created_by_user_fk
    FOREIGN KEY ("createdByUserId") REFERENCES users(id)
);

CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL UNIQUE,
  age INTEGER NOT NULL,
  career VARCHAR NOT NULL,
  semester INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE enrollments (
  id SERIAL PRIMARY KEY,
  "studentId" INTEGER NOT NULL,
  "courseId" INTEGER NOT NULL,
  CONSTRAINT enrollments_student_course_unique UNIQUE ("studentId", "courseId"),
  CONSTRAINT enrollments_student_fk
    FOREIGN KEY ("studentId") REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT enrollments_course_fk
    FOREIGN KEY ("courseId") REFERENCES courses(id) ON DELETE CASCADE
);

COMMIT;
