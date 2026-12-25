import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { CompanyService } from './company.service';
import { Hr } from '../models/hr.model';
import { HrContact } from '../models/company.model';
import { todayIso } from '../../shared/utils/date.util';

@Injectable({ providedIn: 'root' })
export class HrService {
  private readonly sb = inject(SupabaseService);
  private readonly companySvc = inject(CompanyService);

  private readonly _hrs = signal<Hr[]>([]);
  readonly hrs = this._hrs.asReadonly();

  async load(): Promise<void> {
    const { data, error } = await this.sb.client
      .from('hrs')
      .select('*, company:companies(id,name,industry,location)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('HrService.load:', error);
      this.loadFromCompanies();
      return;
    }

    this._hrs.set((data ?? []) as Hr[]);
  }

  /** Saves the new and changed contacts first and removes old ones last, so a failure loses nothing. */
  async replaceForCompany(companyId: string, contacts: HrContact[]): Promise<void> {
    const { data, error: readError } = await this.sb.client
      .from('hrs')
      .select('id, created_at')
      .eq('company_id', companyId);
    if (readError) this.fail('read', readError.message);

    const existing = new Map(
      (data ?? []).map((row) => [row.id as string, row.created_at as string]),
    );
    const rows = contacts.map((contact) => {
      const id = contact.id || crypto.randomUUID();
      return {
        id,
        created_at: existing.get(id) ?? todayIso(),
        company_id: companyId,
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        role: contact.role,
        linkedin_url: contact.linkedin_url ?? '',
      };
    });

    if (rows.length) {
      const { error } = await this.sb.client.from('hrs').upsert(rows);
      if (error) this.fail('save', error.message);
    }

    const keptIds = new Set(rows.map((row) => row.id));
    const removedIds = [...existing.keys()].filter((id) => !keptIds.has(id));
    if (removedIds.length) {
      const { error } = await this.sb.client.from('hrs').delete().in('id', removedIds);
      if (error) this.fail('delete', error.message);
    }

    await this.load();
  }

  async deleteByCompany(companyId: string): Promise<void> {
    const { error } = await this.sb.client.from('hrs').delete().eq('company_id', companyId);
    if (error) this.fail('deleteByCompany', error.message);
    this._hrs.update((list) => list.filter((h) => h.company_id !== companyId));
  }

  clear(): void {
    this._hrs.set([]);
  }

  private fail(step: string, message: string): never {
    console.error(`HrService (${step}):`, message);
    throw new Error(`HR contacts were not updated: ${message}`);
  }

  private loadFromCompanies(): void {
    this._hrs.set(
      this.companySvc.companies().flatMap((company) =>
        company.hrs
          .filter((hr) => hr.name)
          .map((hr, index) => ({
            ...hr,
            id: hr.id ?? `${company.id}-${index}`,
            created_at: company.created_at,
            company_id: company.id,
            company: {
              id: company.id,
              name: company.name,
              industry: company.industry,
              location: company.location,
            },
          })),
      ),
    );
  }
}
