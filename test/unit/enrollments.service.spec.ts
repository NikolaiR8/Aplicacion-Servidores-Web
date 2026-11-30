import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, beforeEach, expect, it, jest } from '@jest/globals';
import { Course } from '../../src/courses/entities/course.entity.js';
import { Enrollment } from '../../src/enrollments/entities/enrollment.entity.js';
import { EnrollmentsService } from '../../src/enrollments/enrollments.service.js';
import { Student } from '../../src/students/entities/student.entity.js';

describe('EnrollmentsService business rules (Jest)', () => {
  const enrollmentsRepo = {
    findOne: jest.fn<() => Promise<Enrollment | null>>(),
    create: jest.fn<() => Enrollment>(),
    save: jest.fn<(enrollment: Enrollment) => Promise<Enrollment>>(),
    remove: jest.fn<() => Promise<Enrollment>>(),
    createQueryBuilder: jest.fn(),
  };
  const studentsRepo = {
    findOne: jest.fn<() => Promise<Student | null>>(),
  };
  const coursesRepo = {
    findOne: jest.fn<() => Promise<Course | null>>(),
  };
  let service: EnrollmentsService;

  function makeStudent(isActive: boolean): Student {
    return Object.assign(new Student(), {
      id: 1,
      name: 'Ana Pérez',
      email: 'ana@example.com',
      age: 20,
      career: 'Software Engineering',
      semester: 4,
      isActive,
    });
  }

  function makeCourse(): Course {
    return Object.assign(new Course(), {
      id: 2,
      title: 'NestJS',
      level: 'beginner',
    });
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        EnrollmentsService,
        { provide: getRepositoryToken(Enrollment), useValue: enrollmentsRepo },
        { provide: getRepositoryToken(Student), useValue: studentsRepo },
        { provide: getRepositoryToken(Course), useValue: coursesRepo },
      ],
    }).compile();

    service = moduleRef.get(EnrollmentsService);
  });

  it('creates an enrollment for an active student and an existing course', async () => {
    const student = makeStudent(true);
    const course = makeCourse();
    const enrollment = Object.assign(new Enrollment(), {
      id: 3,
      student,
      course,
    });
    studentsRepo.findOne.mockResolvedValue(student);
    coursesRepo.findOne.mockResolvedValue(course);
    enrollmentsRepo.findOne.mockResolvedValue(null);
    enrollmentsRepo.create.mockReturnValue(enrollment);
    enrollmentsRepo.save.mockResolvedValue(enrollment);

    await expect(service.create({ studentId: 1, courseId: 2 })).resolves.toBe(
      enrollment,
    );

    expect(enrollmentsRepo.save).toHaveBeenCalledWith(enrollment);
  });

  it('rejects an inactive student without attempting to save', async () => {
    studentsRepo.findOne.mockResolvedValue(makeStudent(false));

    await expect(
      service.create({ studentId: 1, courseId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(coursesRepo.findOne).not.toHaveBeenCalled();
    expect(enrollmentsRepo.save).not.toHaveBeenCalled();
  });

  it('rejects enrollment when the course does not exist', async () => {
    studentsRepo.findOne.mockResolvedValue(makeStudent(true));
    coursesRepo.findOne.mockResolvedValue(null);

    await expect(
      service.create({ studentId: 1, courseId: 2 }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(enrollmentsRepo.save).not.toHaveBeenCalled();
  });

  it('rejects a duplicate student-course pair without attempting to save', async () => {
    studentsRepo.findOne.mockResolvedValue(makeStudent(true));
    coursesRepo.findOne.mockResolvedValue(makeCourse());
    enrollmentsRepo.findOne.mockResolvedValue(
      Object.assign(new Enrollment(), { id: 3 }),
    );

    await expect(
      service.create({ studentId: 1, courseId: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(enrollmentsRepo.save).not.toHaveBeenCalled();
  });
});
