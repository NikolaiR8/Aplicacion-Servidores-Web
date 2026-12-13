import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { Course } from '../courses/entities/course.entity.js';
import { Enrollment } from '../enrollments/entities/enrollment.entity.js';
import { Student } from '../students/entities/student.entity.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../users/user-role.enum.js';

@Injectable()
export class DemoSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoSeedService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const nodeEnv = this.configService.get<string>('NODE_ENV');
    if (nodeEnv === 'test') {
      return;
    }

    const demoPassword = this.configService
      .get<string>('DEMO_SEED_PASSWORD')
      ?.trim();

    if (!demoPassword) {
      return;
    }

    await this.seedDemoData(demoPassword);
  }

  async seedDemoData(demoPassword: string): Promise<void> {
    const usersRepository = this.dataSource.getRepository(User);
    const coursesRepository = this.dataSource.getRepository(Course);
    const studentsRepository = this.dataSource.getRepository(Student);
    const enrollmentsRepository = this.dataSource.getRepository(Enrollment);

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(demoPassword, salt);

    const accounts: Array<{ email: string; role: UserRole }> = [
      { email: 'admin@coursehub.local', role: UserRole.ADMIN },
      { email: 'teacher@coursehub.local', role: UserRole.TEACHER },
      { email: 'student@coursehub.local', role: UserRole.STUDENT },
    ];

    const savedUsers = new Map<UserRole, User>();

    for (const account of accounts) {
      let user = await usersRepository.findOne({
        where: { email: account.email },
      });
      if (!user) {
        user = await usersRepository.save(
          usersRepository.create({
            email: account.email,
            passwordHash,
            role: account.role,
          }),
        );
      }
      savedUsers.set(account.role, user);
    }

    const teacher = savedUsers.get(UserRole.TEACHER)!;
    const admin = savedUsers.get(UserRole.ADMIN)!;

    if ((await coursesRepository.count()) === 0) {
      await coursesRepository.save([
        coursesRepository.create({
          title: 'NestJS y Arquitectura Backend',
          level: 'intermediate',
          createdBy: teacher,
        }),
        coursesRepository.create({
          title: 'TypeScript y React Moderno',
          level: 'beginner',
          createdBy: teacher,
        }),
        coursesRepository.create({
          title: 'PostgreSQL y Contenedores Docker',
          level: 'advanced',
          createdBy: admin,
        }),
      ]);
    }

    if ((await studentsRepository.count()) === 0) {
      await studentsRepository.save([
        studentsRepository.create({
          name: 'Ana Pérez',
          email: 'ana.perez@uleam.edu.ec',
          age: 21,
          career: 'Tecnologías de la Información',
          semester: 7,
          isActive: true,
        }),
        studentsRepository.create({
          name: 'Carlos Mendoza',
          email: 'carlos.mendoza@uleam.edu.ec',
          age: 22,
          career: 'Tecnologías de la Información',
          semester: 7,
          isActive: true,
        }),
        studentsRepository.create({
          name: 'Lucía Vera',
          email: 'lucia.vera@uleam.edu.ec',
          age: 20,
          career: 'Software',
          semester: 5,
          isActive: false,
        }),
      ]);
    }

    if ((await enrollmentsRepository.count()) === 0) {
      const firstStudent = await studentsRepository.findOne({
        where: { isActive: true },
        order: { id: 'ASC' },
      });
      const firstCourse = await coursesRepository.findOne({
        where: {},
        order: { id: 'ASC' },
      });
      if (firstStudent && firstCourse) {
        await enrollmentsRepository.save(
          enrollmentsRepository.create({
            student: firstStudent,
            course: firstCourse,
          }),
        );
      }
    }

    this.logger.log(
      'Demo data verified (admin@coursehub.local, teacher@coursehub.local, student@coursehub.local).',
    );
  }
}
