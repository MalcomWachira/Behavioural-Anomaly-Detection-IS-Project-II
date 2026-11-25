import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule, InjectRepository } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AdminActionLog, AnomalyScore, AuditLog, Dispatch, Inventory, Role, Session, User } from './entities';
import { AdminController, AuthController, InventoryController, RecordsController } from './controllers';
import { AnomalyService } from './anomaly.service';
import { AlertGateway } from './alert.gateway';
import { RcAbacGuard } from './rc-abac.guard';
import { AuditInterceptor } from './audit.interceptor';

const ENTITIES = [Role, User, Session, AuditLog, AnomalyScore, Dispatch, Inventory,  AdminActionLog];

@Injectable() class SeedService implements OnModuleInit {
  constructor(@InjectRepository(Role) private roles: Repository<Role>, @InjectRepository(User) private users: Repository<User>, @InjectRepository(Inventory) private inv: Repository<Inventory>) {}
  async onModuleInit() {
    if (await this.roles.count()) return;
    const r: any = {};
    for (const n of ['Dispatcher', 'Inventory_Manager', 'Administrator']) r[n] = await this.roles.save({ role_name: n });
    const hash = await bcrypt.hash('Passw0rd!', 10);
    await this.users.save([
      { full_name: 'Dan Dispatcher', email: 'dispatcher@demo.ke', password_hash: hash, role: r.Dispatcher, assigned_aor: 'Nairobi West' },
      { full_name: 'Ivy Inventory', email: 'inventory@demo.ke', password_hash: hash, role: r.Inventory_Manager, assigned_aor: 'Nairobi West' },
      { full_name: 'Sam Security', email: 'admin@demo.ke', password_hash: hash, role: r.Administrator, assigned_aor: 'Nairobi Central' },
    ]);
    await this.inv.save([{ item_name: 'Pallet Wrap', stock_quantity: 120, warehouse_aor: 'Nairobi West' }, { item_name: 'Diesel Drums', stock_quantity: 45, warehouse_aor: 'Nairobi East' }]);
  }
}

@Module({
  imports: [
    TypeOrmModule.forRoot({ type: 'postgres', host: process.env.DB_HOST ?? 'localhost', port: 5432, username: process.env.DB_USER ?? 'postgres', password: process.env.DB_PASS ?? '654456', database: process.env.DB_NAME ?? 'logistics', entities: ENTITIES, synchronize: true }),
    TypeOrmModule.forFeature(ENTITIES),
    JwtModule.register({ global: true, secret: process.env.JWT_SECRET ?? 'dev-secret', signOptions: { expiresIn: '8h' } }),
  ],
  controllers: [AuthController, RecordsController, InventoryController, AdminController],
  providers: [AnomalyService, AlertGateway, RcAbacGuard, AuditInterceptor, SeedService],
})
export class AppModule {}


// import { Injectable, Module, OnModuleInit } from '@nestjs/common';
// import { TypeOrmModule, InjectRepository } from '@nestjs/typeorm';
// import { JwtModule } from '@nestjs/jwt';
// import { Repository } from 'typeorm';
// import * as bcrypt from 'bcrypt';
// import { AnomalyScore, AuditLog, Dispatch, Inventory, Role, Session, User } from './entities';
// import { AdminController, AuthController, InventoryController, RecordsController } from './controllers';
// import { AnomalyService } from './anomaly.service';
// import { AlertGateway } from './alert.gateway';
// import { RcAbacGuard } from './rc-abac.guard';
// import { AuditInterceptor } from './audit.interceptor';

// const ENTITIES = [Role, User, Session, AuditLog, AnomalyScore, Dispatch, Inventory];

// @Injectable()
// export class SeedService implements OnModuleInit {
//   constructor(
//     @InjectRepository(Role) private roles: Repository<Role>, 
//     @InjectRepository(User) private users: Repository<User>, 
//     @InjectRepository(Inventory) private inv: Repository<Inventory>
//   ) {}

//   async onModuleInit() {
//     if (await this.roles.count()) return;
    
//     const r: any = {};
//     for (const n of ['Dispatcher', 'Inventory_Manager', 'Administrator']) {
//       r[n] = await this.roles.save({ role_name: n });
//     }
    
//     const hash = await bcrypt.hash('Passw0rd!', 10);
    
//     await this.users.save([
//       { full_name: 'Dan Dispatcher', email: 'dispatcher@demo.ke', password_hash: hash, role: r.Dispatcher, assigned_aor: 'Nairobi West' },
//       { full_name: 'Ivy Inventory', email: 'inventory@demo.ke', password_hash: hash, role: r.Inventory_Manager, assigned_aor: 'Nairobi West' },
//       { full_name: 'Sam Security', email: 'admin@demo.ke', password_hash: hash, role: r.Administrator, assigned_aor: 'Nairobi Central' },
//     ]);
    
//     await this.inv.save([
//       { item_name: 'Pallet Wrap', stock_quantity: 120, warehouse_aor: 'Nairobi West' }, 
//       { item_name: 'Diesel Drums', stock_quantity: 45, warehouse_aor: 'Nairobi East' }
//     ]);
//   }
// }

// @Module({
//   imports: [
//     TypeOrmModule.forRoot({ 
//       type: 'postgres', 
//       host: process.env.DB_HOST ?? 'localhost', 
//       port: 5432, 
//       username: process.env.DB_USER ?? 'postgres', 
//       password: process.env.DB_PASS ?? 'postgres', // Ensure this matches your Postgres password
//       database: process.env.DB_NAME ?? 'logistics', 
//       entities: ENTITIES, 
//       synchronize: true 
//     }),
//     TypeOrmModule.forFeature(ENTITIES),
//     JwtModule.register({ 
//       global: true, 
//       secret: process.env.JWT_SECRET ?? 'dev-secret', 
//       signOptions: { expiresIn: '8h' } 
//     }),
//   ],
//   controllers: [AuthController, RecordsController, InventoryController, AdminController],
//   providers: [AnomalyService, AlertGateway, RcAbacGuard, AuditInterceptor, SeedService],
// })
// export class AppModule {}