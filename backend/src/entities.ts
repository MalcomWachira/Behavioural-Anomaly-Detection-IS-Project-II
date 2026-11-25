import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, OneToOne, JoinColumn, CreateDateColumn } from 'typeorm';

@Entity() export class Role {
  @PrimaryGeneratedColumn() role_id: number;
  @Column({ unique: true }) role_name: string; // Dispatcher | Inventory_Manager | Administrator
  @Column({ nullable: true }) description: string;
  @OneToMany(() => User, (u) => u.role) users: User[];
}
@Entity() export class User {
  @PrimaryGeneratedColumn('uuid') user_id: string;
  @Column() full_name: string;
  @Column({ unique: true }) email: string;
  @Column() password_hash: string;
  @ManyToOne(() => Role, (r) => r.users, { eager: true }) role: Role;
  @Column() assigned_aor: string;
  @CreateDateColumn() created_at: Date;
}
@Entity() export class Session {
  @PrimaryGeneratedColumn('uuid') session_id: string;
  @ManyToOne(() => User) user: User;
  @CreateDateColumn() start_time: Date;
  @Column({ type: 'timestamp', nullable: true }) end_time: Date;
  @Column() host_pc: string;
  @Column() origin_aor: string; // simulated region of the workstation
  @Column() ip_address: string;
  @Column() device_fingerprint: string;
  @Column({ default: true }) is_active: boolean;
}
@Entity() export class AuditLog {
  @PrimaryGeneratedColumn() log_id: number;
  @ManyToOne(() => Session, { onDelete: 'CASCADE' }) session: Session;
  @ManyToOne(() => User) user: User;
  @Column() resource_target: string;
  @Column() action: string; // READ | WRITE
  @CreateDateColumn() timestamp: Date;
  @Column() is_outside_assigned_aor: boolean;
  @Column() is_outside_working_hours: boolean;
}
@Entity() export class AnomalyScore {
  @PrimaryGeneratedColumn() score_id: number;
  @OneToOne(() => Session, { onDelete: 'CASCADE' }) @JoinColumn() session: Session;
  @Column('float') frequency_per_minute: number;
  @Column('int') session_duration: number;
  @Column('float') isolation_forest_score: number;
  @Column() risk_tier: string; // Low | Medium | High
  @Column() flagged_at: Date;
}
@Entity() export class Dispatch {
  @PrimaryGeneratedColumn() trip_id: number;
  @Column() cargo_description: string;
  @Column() origin_aor: string;
  @Column() destination_aor: string;
  @ManyToOne(() => User, { nullable: true }) assignedDispatcher: User;
  @Column({ default: 'Scheduled' }) status: string;
}
@Entity() export class Inventory {
  @PrimaryGeneratedColumn() item_id: number;
  @Column() item_name: string;
  @Column('int') stock_quantity: number;
  @Column() warehouse_aor: string;
  @ManyToOne(() => User, { nullable: true }) lastUpdatedBy: User;
}
@Entity() export class AdminActionLog {
  @PrimaryGeneratedColumn() log_id: number;
  @ManyToOne(() => User) admin: User;
  @Column() action: string; // ADJUST_AOR | REVOKE_SESSION
  @Column() target_user_id: string;
  @Column() target_label: string; // target user's name, kept for readability
  @Column({ nullable: true }) session_id: string;
  @Column({ type: 'text', nullable: true }) old_value: string;
  @Column({ type: 'text', nullable: true }) new_value: string;
  @Column({ type: 'text' }) reason: string;
  @CreateDateColumn() timestamp: Date;
}
