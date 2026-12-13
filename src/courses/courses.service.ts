import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { Course } from './entities/course.entity.js';
import { AuthenticatedUser } from '../auth/authenticated-user.interface.js';
import { CoursesGateway } from './courses.gateway.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly coursesRepository: Repository<Course>,
    private readonly coursesGateway: CoursesGateway,
  ) {}

  async findAll(query: CoursesQueryDto = new CoursesQueryDto()) {
    const { level, page = 1, limit = 10, sortBy = 'id', order = 'ASC' } = query;
    const [items, total] = await this.coursesRepository.findAndCount({
      where: level ? { level } : {},
      order: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number): Promise<Course> {
    const course = await this.coursesRepository.findOneBy({ id });
    if (!course) throw new NotFoundException(`Course ${id} not found`);
    return course;
  }

  async create(dto: CreateCourseDto, actor: AuthenticatedUser) {
    const course = this.coursesRepository.create({
      ...dto,
      createdBy: { id: actor.id },
    });
    const savedCourse = await this.coursesRepository.save(course);
    this.coursesGateway.notifyCourseCreated(savedCourse);
    return savedCourse;
  }

  async remove(id: number) {
    const course = await this.findOne(id);
    await this.coursesRepository.remove(course);
    return course;
  }
}
