import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'users_role_enum') THEN
          CREATE TYPE users_role_enum AS ENUM ('admin', 'teacher', 'student');
        END IF;
      END
      $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR NOT NULL UNIQUE,
        password_hash VARCHAR NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        role users_role_enum NOT NULL DEFAULT 'student'
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id SERIAL PRIMARY KEY,
        title VARCHAR NOT NULL,
        level VARCHAR NOT NULL,
        "createdByUserId" INTEGER,
        CONSTRAINT courses_created_by_user_fk
          FOREIGN KEY ("createdByUserId") REFERENCES users(id)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        email VARCHAR NOT NULL UNIQUE,
        age INTEGER NOT NULL,
        career VARCHAR NOT NULL,
        semester INTEGER NOT NULL,
        "isActive" BOOLEAN NOT NULL DEFAULT TRUE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id SERIAL PRIMARY KEY,
        "studentId" INTEGER NOT NULL,
        "courseId" INTEGER NOT NULL,
        CONSTRAINT enrollments_student_course_unique UNIQUE ("studentId", "courseId"),
        CONSTRAINT enrollments_student_fk
          FOREIGN KEY ("studentId") REFERENCES students(id) ON DELETE CASCADE,
        CONSTRAINT enrollments_course_fk
          FOREIGN KEY ("courseId") REFERENCES courses(id) ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS enrollments;');
    await queryRunner.query('DROP TABLE IF EXISTS students;');
    await queryRunner.query('DROP TABLE IF EXISTS courses;');
    await queryRunner.query('DROP TABLE IF EXISTS users;');
    await queryRunner.query('DROP TYPE IF EXISTS users_role_enum;');
  }
}
