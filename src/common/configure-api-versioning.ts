import { INestApplication, VersioningType } from '@nestjs/common';

export function configureApiVersioning(app: INestApplication): void {
  app.enableVersioning({ type: VersioningType.URI });
}
