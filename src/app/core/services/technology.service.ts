import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Technology } from '../models/technology.model';

@Injectable({ providedIn: 'root' })
export class TechnologyService {
  private readonly sb = inject(SupabaseService);
  private readonly _techs = signal<Technology[]>([]);
  readonly techs = this._techs.asReadonly();

  private readonly byId = computed(() => new Map(this._techs().map((tech) => [tech.id, tech])));

  async load(): Promise<void> {
    const { data, error } = await this.sb.client.from('technologies').select('*').order('name');

    if (error) {
      console.error('TechnologyService.load:', error);
      return;
    }
    this._techs.set(data ?? []);
  }

  async upsert(tech: Technology): Promise<void> {
    const prev = this._techs();
    this._techs.set(
      prev.some((t) => t.id === tech.id)
        ? prev.map((t) => (t.id === tech.id ? tech : t))
        : [...prev, tech],
    );

    const { error } = await this.sb.client.from('technologies').upsert(tech);
    if (error) {
      console.error('TechnologyService.upsert:', error);
      await this.load();
      throw new Error(error.message);
    }
  }

  async delete(id: string): Promise<void> {
    const prev = this._techs();
    this._techs.set(prev.filter((t) => t.id !== id));
    const { error } = await this.sb.client.from('technologies').delete().eq('id', id);
    if (error) {
      console.error('TechnologyService.delete:', error);
      this._techs.set(prev);
      throw new Error(error.message);
    }
  }

  isDuplicate(name: string, excludeId?: string): boolean {
    return this._techs().some(
      (t) => t.name.trim().toLowerCase() === name.trim().toLowerCase() && t.id !== excludeId,
    );
  }

  getById(id: string): Technology | undefined {
    return this.byId().get(id);
  }

  /** Names of the given technologies; ids that no longer exist are left out. */
  namesOf(ids: readonly string[] = []): string[] {
    return ids.map((id) => this.getById(id)?.name ?? '').filter(Boolean);
  }
}
