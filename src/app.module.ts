import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from './user/user.module';
import { PostsModule } from './posts/posts.module';
import * as Joi from 'joi';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './posts/entities/post.entity';
import { RoleModule } from './role/role.module';
import { Role } from './role/entities/role.entity';
import { AuthModule } from './auth/auth.module';
import { Auth } from './auth/entities/auth.entity';
import { User } from './user/entities/user.entity';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CacheModule } from '@nestjs/cache-manager';
import { FileUploadModule } from './file-upload/file-upload.module';
import { File } from './file-upload/entities/file.entity';
import { EventsModule } from './events/events.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { EventModule } from './event/event.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { TripsModule } from './trips/trips.module';
import { Vehicle } from './vehicles/entities/vehicle.entity';
import { Trip } from './trips/entities/trip.entity';
import { RawTelemetry } from './telemetry/entities/telemetry.entity';
import { ScheduleModule } from '@nestjs/schedule';
import { Driver } from './vehicles/entities/driver.entity';
import { Alert } from './trips/entities/alert.entity';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 10,
        },
      ],
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      // validationSchema: Joi.object({
      //   APP_NAME: Joi.string().required().default('NestJS'),
      //   PORT: Joi.number().required().default(3000),
      //   DATABASE_HOST: Joi.string().required(),
      //   DATABASE_PORT: Joi.string().required(),
      //   DATABASE_USER: Joi.string().required(),
      //   DATABASE_PASSWORD: Joi.string().required(),
      //   DATABASE_NAME: Joi.string().required(),
      // }),
    }),
    // TypeOrmModule.forRoot({
    //   type: 'postgres',
    //   host: process.env.DATABASE_HOST,
    //   port: Number(process.env.DATABASE_PORT ?? 5432),
    //   username: process.env.DATABASE_USER,
    //   password: process.env.DATABASE_PASSWORD,
    //   database: process.env.DATABASE_NAME,
    //   autoLoadEntities: true,
    //   synchronize: true, //dev mode
    //   entities: [Post, Role, Auth, User, File],
    // }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      ssl:
        process.env.NODE_ENV === 'production'
          ? { rejectUnauthorized: false }
          : false,
      autoLoadEntities: true,
      synchronize: true, // dev mode only
      entities: [
        Post,
        Role,
        Auth,
        User,
        File,
        Vehicle,
        RawTelemetry,
        Trip,
        Driver,
        Alert,
      ],
    }),

    CacheModule.register({
      isGlobal: true,
      ttl: 30000, //time to live in ms
      max: 100, //number of items
    }),
    UserModule,
    PostsModule,
    RoleModule,
    AuthModule,
    FileUploadModule,
    EventsModule,
    EventModule,
    VehiclesModule,
    TelemetryModule,
    TripsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
