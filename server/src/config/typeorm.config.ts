import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  TypeOrmModuleAsyncOptions,
  TypeOrmModuleOptions,
} from '@nestjs/typeorm';
// import DatabaseLogger from '../database/databaseLogger';

const configService = new ConfigService();

export const typeOrmAsyncConfig: TypeOrmModuleAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: async (): Promise<TypeOrmModuleOptions> => {
    const isProduction = configService.get('NODE_ENV') === 'production';

    return {
      type: 'postgres',
      // logger: new DatabaseLogger(),
      host: configService.get('POSTGRES_HOST') || 'localhost',
      port: configService.get('POSTGRES_PORT'),
      username: configService.get('POSTGRES_USER'),
      password: configService.get('POSTGRES_PASSWORD'),
      database: configService.get('POSTGRES_DB'),
      entities: [
        __dirname + '/../**/*.entity.ts',
        __dirname + '/../**/*.entity.js',
      ],
      // Migrations are executed explicitly through the TypeORM CLI. Loading
      // source and compiled migrations in the app can import the same class
      // twice under Node's ESM/CJS interop.
      migrationsTableName: 'migrations',
      extra: {
        charset: 'utf8mb4_unicode_ci',
      },
      synchronize: false,
      migrationsRun: false,
      autoLoadEntities: true,
      logging: true,
      ssl: isProduction ? { rejectUnauthorized: false } : false,
    };
  },
};
