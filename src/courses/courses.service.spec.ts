import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CoursesService } from './courses.service.js';
import { CoursesGateway } from './courses.gateway.js';
import { Course } from './entities/course.entity.js';
import { UserRole } from '../users/user-role.enum.js';

describe('CoursesService', () => {
  let service: CoursesService;
  const repository = {
    findAndCount: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  };
  const coursesGateway = {
    notifyCourseCreated: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: repository,
        },
        {
          provide: CoursesGateway,
          useValue: coursesGateway,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('notifies WebSocket clients after persisting a created course', async () => {
    const actor = {
      id: 7,
      email: 'teacher@test.com',
      role: UserRole.TEACHER,
    };
    const course = { id: 12, title: 'NestJS', level: 'beginner' };
    repository.create.mockReturnValue(course);
    repository.save.mockResolvedValue(course);

    await expect(
      service.create({ title: 'NestJS', level: 'beginner' }, actor),
    ).resolves.toEqual(course);

    expect(coursesGateway.notifyCourseCreated).toHaveBeenCalledWith(course);
  });
});
