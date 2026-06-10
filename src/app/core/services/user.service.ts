import { Injectable, signal } from '@angular/core';
import { SupabaseService }   from './supabase.service';
import { UserProfile }       from '../models/user-profile.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly _users = signal<UserProfile[]>([]);
  readonly users = this._users.asReadonly();

  constructor(private sb: SupabaseService) {}

  // ---------- LOAD ----------
  async load(): Promise<void> {
    const { data, error } = await this.sb.client
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) { console.error('UserService.load:', error); return; }
    this._users.set((data ?? []) as UserProfile[]);
  }

  // ---------- UPSERT (create + update) ----------
  async upsert(u: UserProfile): Promise<void> {
    const { error } = await this.sb.client.from('users').upsert(u);
    if (error) { console.error('UserService.upsert:', error); throw new Error(error.message); }
    await this.load();
  }

  // ---------- DELETE ----------
  async delete(id: string): Promise<void> {
    this._users.update(list => list.filter(u => u.id !== id));
    const { error } = await this.sb.client.from('users').delete().eq('id', id);
    if (error) {
      console.error('UserService.delete:', error);
      await this.load();
      throw new Error(error.message);
    }
  }

  getById(id: string): UserProfile | undefined {
    return this._users().find(u => u.id === id);
  }
}
