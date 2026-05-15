import { Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Application } from '../models/application.model';

@Injectable({ providedIn: 'root' })

export class ApplicationService {
  private readonly _apps = signal<Application[]>([]);
  readonly apps = this._apps.asReadonly();

  constructor(private sb: SupabaseService) { }

  async load(): Promise<void> {
    const { data, error } = await this.sb.client.from('applications').select('*');
    if (error) { console.error('ApplicationService.load:', error); return; }
    this._apps.set(data ?? []);
  }

  async upsert(app: Application): Promise<void> {
    const prev = this._apps();
    this._apps.set(prev.some(a => a.id === app.id)
      ? prev.map(a => a.id === app.id ? app : a)
      : [...prev, app]
    );

    const { error } = await this.sb.client.from('applications').upsert(app);
    if (error) {
      console.error('ApplicationService.upsert error:', error);
      if (error.code === '42501') { // RLS violation
        return;
      }
      await this.load();
      throw new Error(error.message);
    }
  }

  async updateStatus(id: string, status: Application['status'], note?: string): Promise<void> {
    const app = this._apps().find(a => a.id === id);
    if (!app) return;
    await this.upsert({
      ...app,
      status,
      notes: note ? `${app.notes ?? ''}\n${note}`.trim() : app.notes,
    });
  }

  async delete(id: string): Promise<void> {
    this._apps.set(this._apps().filter(a => a.id !== id));
    const { error } = await this.sb.client.from('applications').delete().eq('id', id);
    if (error) {
      console.error('ApplicationService.delete:', error);
      await this.load();
      throw new Error(error.message);
    }
  }

  async deleteByCompany(cid: string): Promise<void> {
    const prev = this._apps();
    this._apps.set(prev.filter(a => a.cid !== cid));
    const { error } = await this.sb.client.from('applications').delete().eq('cid', cid);
    if (error) {
      console.error('ApplicationService.deleteByCompany:', error);
      this._apps.set(prev);
      throw new Error(error.message);
    }
  }
}
