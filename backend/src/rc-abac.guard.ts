import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from './entities';

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
export const WORKING_HOURS = { start: 7, end: 18 }; // must match training pipeline

@Injectable()
export class RcAbacGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector, @InjectRepository(Session) private sessions: Repository<Session>) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    try { req.user = this.jwt.verify((req.headers.authorization || '').replace('Bearer ', '')); }
    catch { throw new UnauthorizedException(); }
    const open = await this.sessions.countBy({ session_id: req.user.sid, is_active: true });
    if (!open) throw new UnauthorizedException('Session ended');
    const roles = this.reflector.get<string[]>('roles', ctx.getHandler());
    if (roles && !roles.includes(req.user.role)) throw new ForbiddenException(); // RBAC (static)
    // ABAC context attributes: attached, NOT enforced. Anomalies alert passively (proposal 1.4).
    const h = new Date().getHours();
    req.ctx = {
      outsideHours: h < WORKING_HOURS.start || h > WORKING_HOURS.end,
      outsideAor: (req.headers['x-origin-aor'] || req.user.aor) !== req.user.aor,
    };
    return true;
  }
}
