import { Injectable, signal } from '@angular/core';
import { SupabaseService }    from './supabase.service';
import { Company }            from '../models/company.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly _companies = signal<Company[]>([]);
  readonly companies = this._companies.asReadonly();

  constructor(private sb: SupabaseService) {}

  async load(): Promise<void> {
    const { data, error } = await this.sb.client.from('companies').select('*').order('created_at', { ascending: false });
    if (error) { console.error('companies:', error); return; }
    this._companies.set(data ?? []);
  }

  async upsert(company: Company): Promise<void> {
    const prev = this._companies();
    // Optimistic update
    this._companies.set(
      prev.some(c => c.id === company.id)
        ? prev.map(c => c.id === company.id ? company : c)
        : [company, ...prev]
    );
    const { error } = await this.sb.client.from('companies').upsert(company);
    if (error) {
      console.error(error);
      await this.load();
      throw new Error(error.message || 'Company was not saved.');
    } // rollback on fail
  }

  async delete(id: string): Promise<void> {
    this._companies.set(this._companies().filter(c => c.id !== id));
    const { error } = await this.sb.client.from('companies').delete().eq('id', id);
    if (error) {
      console.error(error);
      await this.load();
      throw new Error(error.message || 'Company was not deleted.');
    }
  }

  getById(id: string): Company | undefined {
    return this._companies().find(c => c.id === id);
  }

  isDuplicate(name: string, excludeId?: string): boolean {
    return this._companies().some(c =>
      c.name.trim().toLowerCase() === name.trim().toLowerCase() && c.id !== excludeId
    );
  }
}
