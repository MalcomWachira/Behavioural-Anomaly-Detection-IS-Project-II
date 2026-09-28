import { Body, Controller, Get, Param, Patch, Post, Req, UnauthorizedException, UseGuards, UseInterceptors } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { Dispatch, Inventory, Session, User } from './entities';
import { RcAbacGuard, Roles } from './rc-abac.guard';
import { AuditInterceptor } from './audit.interceptor';
import { AnomalyService } from './anomaly.service';

@Controller('auth')
export class AuthController {
  constructor(@InjectRepository(User) private users: Repository<User>, @InjectRepository(Session) private sessions: Repository<Session>, private jwt: JwtService) {}
  @Post('login') async login(@Body() b: any, @Req() req: any) {
    const u = await this.users.findOne({ where: { email: b.email }, relations: ['role'] });
    if (!u || !(await bcrypt.compare(b.password, u.password_hash))) throw new UnauthorizedException('Invalid credentials');
    const s = await this.sessions.save(this.sessions.create({
      user: u, host_pc: b.hostPc, origin_aor: b.originAor, ip_address: req.ip,
      device_fingerprint: createHash('md5').update(b.hostPc).digest('hex').slice(0, 12),
    }));
    const token = this.jwt.sign({ sub: u.user_id, sid: s.session_id, role: u.role.role_name, aor: u.assigned_aor });
    return { token, user: { name: u.full_name, role: u.role.role_name, aor: u.assigned_aor } };
  }
  @Post('logout') @UseGuards(RcAbacGuard) async logout(@Req() req: any) {
    await this.sessions.update(req.user.sid, { is_active: false, end_time: new Date() });
    return { ok: true };
  }
}

@Controller('records') @UseGuards(RcAbacGuard) @UseInterceptors(AuditInterceptor)
export class RecordsController {
  constructor(@InjectRepository(Dispatch) private repo: Repository<Dispatch>) {}
  // Inventory managers may read cargo (RBAC permits) so ABAC/ML can flag "curious" browsing.
  @Get('cargo') @Roles('Dispatcher', 'Inventory_Manager', 'Administrator') list() { return this.repo.find({ order: { trip_id: 'DESC' } }); }
  @Post('trips') @Roles('Dispatcher') create(@Body() b: any, @Req() req: any) {
    return this.repo.save(this.repo.create({ ...b, assignedDispatcher: { user_id: req.user.sub } }));
  }
  @Patch('trips/:id/status') @Roles('Dispatcher') async status(@Param('id') id: number, @Body() b: any) {
    await this.repo.update(id, { status: b.status }); return { ok: true };
  }
}

@Controller('inventory') @UseGuards(RcAbacGuard) @UseInterceptors(AuditInterceptor)
export class InventoryController {
  constructor(@InjectRepository(Inventory) private repo: Repository<Inventory>) {}
  @Get() @Roles('Inventory_Manager', 'Administrator') list() { return this.repo.find({ order: { item_id: 'ASC' } }); }
  @Patch(':id') @Roles('Inventory_Manager') async update(@Param('id') id: number, @Body() b: any, @Req() req: any) {
    await this.repo.update(id, { stock_quantity: b.stock_quantity, lastUpdatedBy: { user_id: req.user.sub } as User }); return { ok: true };
  }
}

// Admin-only, deliberately NOT audited/scored (avoids dashboard polling feedback loop).
@Controller('admin') @UseGuards(RcAbacGuard)
export class AdminController {
  constructor(private anomaly: AnomalyService, @InjectRepository(User) private users: Repository<User>) {}
  @Get('alerts') @Roles('Administrator') alerts() { return this.anomaly.list(); }
  @Get('summary') @Roles('Administrator') summary() { return this.anomaly.summary(); }
  @Get('alerts/:sid/audit') @Roles('Administrator') audit(@Param('sid') sid: string) { return this.anomaly.audit(sid); }
  @Patch('users/:id/aor') @Roles('Administrator') async setAor(@Param('id') id: string, @Body() b: any) { // human-in-the-loop
    await this.users.update(id, { assigned_aor: b.assigned_aor }); return { ok: true };
  }
}
