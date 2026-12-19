import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { IS_PUBLIC, ROLES } from './auth.decorators.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');

    let payload: { sub: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
    }
    // ตรวจกับ DB ทุกครั้ง เพื่อให้การปิดบัญชีพนักงาน/เปลี่ยนสิทธิ์มีผลทันที
    const staff = await this.prisma.staff.findUnique({ where: { id: payload.sub } });
    if (!staff || !staff.active) throw new UnauthorizedException('บัญชีถูกปิดใช้งาน');
    req.user = { id: staff.id, name: staff.name, username: staff.username, role: staff.role };

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES, targets);
    if (roles?.length && !roles.includes(staff.role)) throw new ForbiddenException('ไม่มีสิทธิ์ใช้งานส่วนนี้');
    return true;
  }
}
