import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.decorators.js';
declare class CreateStaffDto {
    name: string;
    username: string;
    password: string;
    role?: string;
}
declare class UpdateStaffDto {
    name?: string;
    password?: string;
    role?: string;
    active?: boolean;
}
export declare class StaffController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(): import("@prisma/client").Prisma.PrismaPromise<{
        id: number;
        username: string;
        name: string;
        role: string;
        active: boolean;
        createdAt: Date;
    }[]>;
    create(dto: CreateStaffDto): Promise<{
        id: number;
        username: string;
        name: string;
        role: string;
        active: boolean;
        createdAt: Date;
    }>;
    update(id: number, dto: UpdateStaffDto, me: AuthUser): Promise<{
        id: number;
        username: string;
        name: string;
        role: string;
        active: boolean;
        createdAt: Date;
    }>;
}
export declare class StaffModule {
}
export {};
