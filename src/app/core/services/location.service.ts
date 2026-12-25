import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Location } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly sb = inject(SupabaseService);
  private readonly _locations = signal<Location[]>([]);
  readonly locations = this._locations.asReadonly();

  /** Distinct sorted cities — computed automatically from signal */
  readonly cities = computed(() => [...new Set(this._locations().map((l) => l.city))].sort());

  async load(): Promise<void> {
    const { data, error } = await this.sb.client.from('locations').select('*').order('city');
    if (error) {
      console.error('LocationService.load:', error);
      return;
    }
    this._locations.set(data ?? []);
  }

  areasForCity(city: string): string[] {
    return [
      ...new Set(
        this._locations()
          .filter((l) => !city || l.city === city)
          .map((l) => l.area)
          .filter(Boolean),
      ),
    ].sort();
  }

  async upsert(loc: Location): Promise<void> {
    const prev = this._locations();
    // Optimistic update
    this._locations.set(
      prev.some((l) => l.id === loc.id)
        ? prev.map((l) => (l.id === loc.id ? loc : l))
        : [...prev, loc],
    );

    const { error } = await this.sb.client.from('locations').upsert(loc);
    if (error) {
      console.error('LocationService.upsert:', error);
      await this.load();
      throw new Error(error.message);
    }
  }

  async delete(id: string): Promise<void> {
    const prev = this._locations();
    this._locations.set(prev.filter((l) => l.id !== id));
    const { error } = await this.sb.client.from('locations').delete().eq('id', id);
    if (error) {
      console.error('LocationService.delete:', error);
      this._locations.set(prev);
      throw new Error(error.message);
    }
  }

  isDuplicate(city: string, area: string, excludeId?: string): boolean {
    return this._locations().some(
      (l) =>
        l.city.toLowerCase() === city.toLowerCase() &&
        (l.area ?? '').toLowerCase() === area.toLowerCase() &&
        l.id !== excludeId,
    );
  }
}
