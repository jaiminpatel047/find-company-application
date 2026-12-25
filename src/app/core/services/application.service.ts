import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AppStatus, Application } from '../models/application.model';

@Injectable({ providedIn: 'root' })
export class ApplicationService {
  private readonly sb = inject(SupabaseService);
  private readonly _apps = signal<Application[]>([]);
  readonly apps = this._apps.asReadonly();

  async load(): Promise<void> {
    const { data, error } = await this.sb.client.from('applications').select('*');
    if (error) {
      console.error('ApplicationService.load:', error);
      return;
    }
    this._apps.set(data ?? []);
  }

  async upsert(app: Application): Promise<void> {
    const { error } = await this.sb.client.from('applications').upsert(app);
    if (error) {
      console.error('ApplicationService.upsert:', error);
      throw new Error(error.message);
    }
    this._apps.update((list) =>
      list.some((a) => a.id === app.id)
        ? list.map((a) => (a.id === app.id ? app : a))
        : [...list, app],
    );
  }

  async updateStatus(id: string, status: AppStatus, note?: string): Promise<void> {
    const app = this._apps().find((a) => a.id === id);
    if (!app) throw new Error('This application no longer exists.');
    const notes = note ? `${app.notes ?? ''}\n${note}`.trim() : app.notes;
    await this.upsert({ ...app, status, notes });
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.sb.client.from('applications').delete().eq('id', id);
    if (error) {
      console.error('ApplicationService.delete:', error);
      throw new Error(error.message);
    }
    this._apps.update((list) => list.filter((a) => a.id !== id));
  }

  async deleteByCompany(cid: string): Promise<void> {
    const { error } = await this.sb.client.from('applications').delete().eq('cid', cid);
    if (error) {
      console.error('ApplicationService.deleteByCompany:', error);
      throw new Error(error.message);
    }
    this._apps.update((list) => list.filter((a) => a.cid !== cid));
  }

  clear(): void {
    this._apps.set([]);
  }
}
