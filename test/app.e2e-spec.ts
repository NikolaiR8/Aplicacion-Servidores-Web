import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { DataSource, Repository } from 'typeorm';
import request from 'supertest';
import { io, type Socket } from 'socket.io-client';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { AppModule } from '../src/app.module.js';
import { HttpErrorFilter } from '../src/common/filters/http-error.filter.js';
import { TimingInterceptor } from '../src/common/interceptors/timing.interceptor.js';
import { Course } from '../src/courses/entities/course.entity.js';
import { Enrollment } from '../src/enrollments/entities/enrollment.entity.js';
import { User } from '../src/users/entities/user.entity.js';
import { UserRole } from '../src/users/user-role.enum.js';
import { configureSwagger } from '../src/common/configure-swagger.js';
import { configureApiVersioning } from '../src/common/configure-api-versioning.js';

describe('CourseHub API (e2e)', () => {
  let app: INestApplication;
  let websocketUrl: string;
  let dataSource: DataSource;
  let users: Repository<User>;
  let courses: Repository<Course>;
  let jwtService: JwtService;
  let courseId: number;
  let ownerToken: string;
  let otherTeacherToken: string;
  let studentToken: string;

  async function clearTestData(): Promise<void> {
    await dataSource.createQueryBuilder().delete().from(Enrollment).execute();
    await dataSource.createQueryBuilder().delete().from(Course).execute();
    await dataSource.createQueryBuilder().delete().from(User).execute();
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpErrorFilter());
    app.useGlobalInterceptors(new TimingInterceptor());
    configureApiVersioning(app);
    configureSwagger(app);
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    if (!address || typeof address === 'string') {
      throw new Error('Could not determine the e2e HTTP server port.');
    }
    websocketUrl = `http://127.0.0.1:${address.port}`;

    dataSource = app.get(DataSource);
    users = dataSource.getRepository(User);
    courses = dataSource.getRepository(Course);
    jwtService = app.get(JwtService);
  });

  beforeEach(async () => {
    await clearTestData();

    const owner = await users.save(
      users.create({
        email: 'owner@e2e.test',
        passwordHash: 'not-used-by-these-tests',
        role: UserRole.TEACHER,
      }),
    );
    const otherTeacher = await users.save(
      users.create({
        email: 'other-teacher@e2e.test',
        passwordHash: 'not-used-by-these-tests',
        role: UserRole.TEACHER,
      }),
    );
    const student = await users.save(
      users.create({
        email: 'student@e2e.test',
        passwordHash: 'not-used-by-these-tests',
        role: UserRole.STUDENT,
      }),
    );
    const course = await courses.save(
      courses.create({
        title: 'E2E course',
        level: 'beginner',
        createdBy: owner,
      }),
    );

    courseId = course.id;
    ownerToken = jwtService.sign({
      sub: owner.id,
      email: owner.email,
      role: owner.role,
    });
    otherTeacherToken = jwtService.sign({
      sub: otherTeacher.id,
      email: otherTeacher.email,
      role: otherTeacher.role,
    });
    studentToken = jwtService.sign({
      sub: student.id,
      email: student.email,
      role: student.role,
    });
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await clearTestData();
    }
    await app?.close();
  });

  it('returns the seeded courses from the public endpoint', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/courses')
      .expect(200);

    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: courseId, title: 'E2E course' }),
      ]),
    );
  });

  it('publishes the OpenAPI contract with JWT authorization and course routes', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(response.body.info).toMatchObject({
      title: 'CourseHub API',
      version: '1.0.0',
    });
    expect(response.body.paths).toHaveProperty('/v1/courses');
    expect(response.body.paths['/v1/courses'].post.security).toContainEqual({
      bearer: [],
    });
    expect(response.body.paths['/v1/courses'].post.responses).toHaveProperty(
      '401',
    );
    expect(response.body.paths['/v1/courses'].post.responses).toHaveProperty(
      '403',
    );
    expect(
      response.body.paths['/v1/courses'].post.requestBody.content[
        'application/json'
      ].schema,
    ).toHaveProperty('$ref');
    expect(response.body.paths).toHaveProperty('/v1/auth/login');
    expect(response.body.paths['/v1/auth/me'].get.security).toContainEqual({
      bearer: [],
    });
    expect(response.body.components.securitySchemes.bearer).toBeDefined();
  });

  it('does not expose the unversioned courses route', async () => {
    await request(app.getHttpServer()).get('/courses').expect(404);
  });

  it('registers a student account, logs in, and returns its authenticated profile', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({ email: 'new-student@e2e.test', password: 'Password123!' })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'new-student@e2e.test', password: 'Password123!' })
      .expect(200);

    expect(login.body.user).toMatchObject({
      email: 'new-student@e2e.test',
      role: UserRole.STUDENT,
    });
    expect(typeof login.body.accessToken).toBe('string');

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe('new-student@e2e.test');
      });
  });

  it('rejects invalid course data before reaching persistence', async () => {
    await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Invalid level', level: 'expert' })
      .expect(400);

    expect(await courses.count()).toBe(1);
  });

  it('forbids a student role from creating a course', async () => {
    await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Student course', level: 'beginner' })
      .expect(403);

    expect(await courses.count()).toBe(1);
  });

  it('notifies connected WebSocket clients after a course is created', async () => {
    const socket = io(`${websocketUrl}/courses`, {
      autoConnect: false,
      timeout: 3000,
      transports: ['websocket'],
    });

    try {
      const connectedNotice = waitForSocketEvent(socket, 'courses:connected');
      socket.connect();
      await expect(connectedNotice).resolves.toEqual({
        message: 'Connected to CourseHub course notifications.',
      });

      const createdNotice = waitForSocketEvent(socket, 'courses:created');
      await request(app.getHttpServer())
        .post('/v1/courses')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ title: 'Realtime course', level: 'beginner' })
        .expect(201);

      await expect(createdNotice).resolves.toMatchObject({
        title: 'Realtime course',
        level: 'beginner',
      });
    } finally {
      socket.disconnect();
    }
  });

  it('requires an authenticated teaching or admin role to read students', async () => {
    await request(app.getHttpServer())
      .get('/v1/students')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);

    await request(app.getHttpServer()).get('/v1/students').expect(401);
  });

  it('rejects a protected update without a JWT', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/v1/courses/${courseId}`)
      .send({ title: 'Unauthorized update' })
      .expect(401);

    expect(response.body).toMatchObject({
      statusCode: 401,
      path: `/v1/courses/${courseId}`,
    });
  });

  function waitForSocketEvent(socket: Socket, eventName: string) {
    return new Promise<unknown>((resolve, reject) => {
      const onEvent = (payload: unknown) => {
        clearTimeout(timer);
        resolve(payload);
      };
      const timer = setTimeout(() => {
        socket.off(eventName, onEvent);
        reject(
          new Error(`Timed out waiting for WebSocket event "${eventName}".`),
        );
      }, 5000);

      socket.once(eventName, onEvent);
    });
  }

  it('rejects a teacher updating another teacher course', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${otherTeacherToken}`)
      .send({ title: 'Foreign course update' })
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      message: 'You cannot modify this course',
    });
  });

  it('allows the owner teacher to update the course', async () => {
    await request(app.getHttpServer())
      .patch(`/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Updated E2E course' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.title).toBe('Updated E2E course');
      });

    const updatedCourse = await courses.findOneByOrFail({ id: courseId });
    expect(updatedCourse.title).toBe('Updated E2E course');
  });
});
