var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
let AppModule = class AppModule {
};
AppModule = __decorate([
    Module({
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
], AppModule);
export { AppModule };
//# sourceMappingURL=app.module.js.map