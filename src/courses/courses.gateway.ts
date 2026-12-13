import { ConfigService } from '@nestjs/config';
import {
  OnGatewayInit,
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import type { Course } from './entities/course.entity.js';

@WebSocketGateway({
  namespace: '/courses',
})
export class CoursesGateway implements OnGatewayConnection, OnGatewayInit {
  @WebSocketServer()
  private readonly namespace: Namespace;

  constructor(private readonly configService: ConfigService) {}

  afterInit(namespace: Namespace): void {
    const origins = this.configService
      .getOrThrow<string>('CORS_ORIGINS')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

    namespace.server.engine.opts.cors = { origin: origins };
  }

  handleConnection(client: Socket): void {
    client.emit('courses:connected', {
      message: 'Connected to CourseHub course notifications.',
    });
  }

  notifyCourseCreated(course: Course): void {
    this.namespace.emit('courses:created', {
      id: course.id,
      title: course.title,
      level: course.level,
    });
  }
}
