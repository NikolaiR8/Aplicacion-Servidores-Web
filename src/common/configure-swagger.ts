import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(app: INestApplication, publicApiUrl?: string): void {
  const builder = new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription(
      'API v1 para la gestión de cursos, estudiantes y matrículas. Las operaciones protegidas requieren un JWT Bearer.',
    )
    .setVersion('1.0.0')
    .addBearerAuth();

  if (publicApiUrl && publicApiUrl.trim()) {
    builder.addServer(publicApiUrl.trim(), 'Producción / Despliegue');
  }

  builder
    .addServer('http://localhost:3000', 'Local (desarrollo)')
    .addServer('http://localhost:3001', 'Docker Compose (local)');

  const config = builder.build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
}
