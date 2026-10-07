import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { tap } from 'rxjs';
import { AnomalyService } from './anomaly.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private anomaly: AnomalyService) {}
  intercept(ctx: ExecutionContext, next: CallHandler) {
    const req = ctx.switchToHttp().getRequest();
    // Fire-and-forget so logging/scoring never slows the operational response
    return next.handle().pipe(tap(() => { this.anomaly.record(req).catch((e) => console.error('audit/score failed', e.message)); }));
  }
}
