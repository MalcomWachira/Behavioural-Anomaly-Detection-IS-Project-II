import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AnomalyScore, AuditLog, Session } from './entities';
import { AlertGateway } from './alert.gateway';

// Combines SessionAggregatorService + FastApiClientService from the class diagram.
@Injectable()
export class AnomalyService {
  constructor(
    @InjectRepository(AuditLog) private logs: Repository<AuditLog>,
    @InjectRepository(Session) private sessions: Repository<Session>,
    @InjectRepository(AnomalyScore) private scores: Repository<AnomalyScore>,
    private gateway: AlertGateway,
  ) {}

  async record(req: any) {
    await this.logs.save(this.logs.create({
      session: { session_id: req.user.sid } as Session, user: { user_id: req.user.sub } as any,
      resource_target: req.originalUrl.split('?')[0], action: req.method === 'GET' ? 'READ' : 'WRITE',
      is_outside_assigned_aor: req.ctx.outsideAor, is_outside_working_hours: req.ctx.outsideHours,
    }));
    await this.score(req.user.sid, req.user.role);
  }

  // NOTE: feature definitions must mirror the training pipeline exactly.
  async buildVector(sid: string, role: string) {
    const s = await this.sessions.findOneByOrFail({ session_id: sid });
    const logs = await this.logs.find({ where: { session: { session_id: sid } } });
    // const minutes = Math.max((Date.now() - s.start_time.getTime()) / 60000, 1 / 60);
    const minutes = Math.max((Date.now() - s.start_time.getTime()) / 60000, 1.0);
    const cargo = logs.filter((l) => l.resource_target.includes('/records/cargo')).length;
    return {
      session_id: sid, session_duration: minutes,
      is_outside_working_hours: +logs.some((l) => l.is_outside_working_hours),
      is_outside_assigned_aor: +logs.some((l) => l.is_outside_assigned_aor),
      frequency_per_minute: cargo / minutes, cargo_access_count: cargo,
      is_curious_behavior: +(role === 'Inventory_Manager' && cargo > 0), logistics_role: role,
    };
  }

  async score(sid: string, role: string) {
    const vec = await this.buildVector(sid, role);
    const res = await fetch(process.env.FASTAPI_URL ?? 'http://localhost:8000/api/v1/score', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vec),
    });
    if (!res.ok) return;
    // const r = await res.json();
    const r = await res.json() as { isolation_forest_score: number; risk_tier: string };
    const existing = await this.scores.findOne({ where: { session: { session_id: sid } } });
    await this.scores.save(this.scores.merge(existing ?? this.scores.create({ session: { session_id: sid } as Session }), {
      frequency_per_minute: vec.frequency_per_minute, session_duration: Math.round(vec.session_duration),
      isolation_forest_score: r.isolation_forest_score, risk_tier: r.risk_tier, flagged_at: new Date(),
    }));
    if (r.risk_tier !== 'Low') this.gateway.emit(await this.alertFor(sid));
  }

  async alertFor(sid: string) {
    const sc = await this.scores.findOneOrFail({ where: { session: { session_id: sid } }, relations: ['session', 'session.user', 'session.user.role'] });
    const logs = await this.logs.find({ where: { session: { session_id: sid } } });
    const u = sc.session.user;
    return {
      session_id: sid, timestamp: sc.flagged_at, user_id: u.user_id, full_name: u.full_name, role: u.role.role_name,
      host_pc: sc.session.host_pc, score: sc.isolation_forest_score, tier: sc.risk_tier,
      request_frequency: sc.frequency_per_minute, duration: sc.session_duration,
      outside_hours: logs.some((l) => l.is_outside_working_hours), outside_aor: logs.some((l) => l.is_outside_assigned_aor),
      assigned_aor: u.assigned_aor, origin_aor: sc.session.origin_aor,
      session_active: sc.session.is_active,
    };
  }

  async list() {
    const rows = await this.scores.find({ where: { risk_tier: In(['Medium', 'High']) }, order: { flagged_at: 'DESC' }, take: 200, relations: ['session'] });
    return Promise.all(rows.map((r) => this.alertFor(r.session.session_id)));
  }
  async summary() {
    return {
      active_sessions: await this.sessions.countBy({ is_active: true }),
      flagged: await this.scores.countBy({ risk_tier: In(['Medium', 'High']) }),
      high: await this.scores.countBy({ risk_tier: 'High' }),
    };
  }
  audit(sid: string) { return this.logs.find({ where: { session: { session_id: sid } }, order: { timestamp: 'ASC' } }); }
}
