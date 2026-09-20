import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
export const WORKING_HOURS = { start: 7, end: 18 }; // must match training pipeline

@Injectable()
export class RcAbacGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    try { req.user = this.jwt.verify((req.headers.authorization || '').replace('Bearer ', '')); }
    catch { throw new UnauthorizedException(); }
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
