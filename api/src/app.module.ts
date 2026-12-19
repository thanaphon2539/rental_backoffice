import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.service.js';
import { AuthModule } from './auth/auth.module.js';
import { StaffModule } from './staff/staff.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { DressesModule } from './dresses/dresses.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { PublicModule } from './public/public.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    StaffModule,
    CategoriesModule,
    DressesModule,
    BookingsModule,
    PaymentsModule,
    UploadsModule,
    DashboardModule,
    PublicModule,
  ],
})
export class AppModule {}
