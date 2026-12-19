var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { IS_PUBLIC, ROLES } from './auth.decorators.js';
let AuthGuard = class AuthGuard {
    jwt;
    reflector;
    prisma;
    constructor(jwt, reflector, prisma) {
        this.jwt = jwt;
        this.reflector = reflector;
        this.prisma = prisma;
    }
    async canActivate(ctx) {
        const targets = [ctx.getHandler(), ctx.getClass()];
        if (this.reflector.getAllAndOverride(IS_PUBLIC, targets))
            return true;
        const req = ctx.switchToHttp().getRequest();
        const [type, token] = (req.headers.authorization ?? '').split(' ');
        if (type !== 'Bearer' || !token)
            throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
        let payload;
        try {
            payload = await this.jwt.verifyAsync(token);
        }
        catch {
            throw new UnauthorizedException('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
        }
        const staff = await this.prisma.staff.findUnique({ where: { id: payload.sub } });
        if (!staff || !staff.active)
            throw new UnauthorizedException('บัญชีถูกปิดใช้งาน');
        req.user = { id: staff.id, name: staff.name, username: staff.username, role: staff.role };
        const roles = this.reflector.getAllAndOverride(ROLES, targets);
        if (roles?.length && !roles.includes(staff.role))
            throw new ForbiddenException('ไม่มีสิทธิ์ใช้งานส่วนนี้');
        return true;
    }
};
AuthGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [JwtService,
        Reflector,
        PrismaService])
], AuthGuard);
export { AuthGuard };
//# sourceMappingURL=auth.guard.js.map