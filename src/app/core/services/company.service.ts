import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Company, HrContact } from '../models/company.model';

type CompanyRow = Omit<Company, 'tech_ids' | 'hrs'> & {
  company_technologies: { technology_id: string }[] | null;
  hrs: HrContact[] | null;
};

/** Must match the columns granted to visitors in supabase/02-hide-private-columns.sql. */
const PUBLIC_COLUMNS = 'id, created_at, name, industry, location, address, website, linkedin_url';

const RLS_VIOLATION = '42501';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly sb = inject(SupabaseService);

  private readonly _companies = signal<Company[]>([]);
  readonly companies = this._companies.asReadonly();

  private readonly _loadFailed = signal(false);
  readonly loadFailed = this._loadFailed.asReadonly();

  /** Visitors get the public columns only; private ones such as notes need a login. */
  async load(): Promise<void> {
    const { data: auth } = await this.sb.client.auth.getSession();
    const columns = auth.session ? '*' : PUBLIC_COLUMNS;
    const { data, error } = await this.sb.client
      .from('companies')
      .select(`${columns}, company_technologies(technology_id), hrs(*)`)
      .order('created_at', { ascending: false });
    this._loadFailed.set(!!error);
    if (error) {
      console.error('CompanyService.load:', error);
      return;
    }

    this._companies.set(
      ((data ?? []) as unknown as CompanyRow[]).map(
        ({ company_technologies, hrs, ...company }) => ({
          ...company,
          notes: company.notes ?? '',
          tech_ids: (company_technologies ?? []).map((link) => link.technology_id),
          hrs: hrs ?? [],
        }),
      ),
    );
  }

  async upsert(company: Company): Promise<void> {
    // Only send columns that exist in the 'companies' table
    const { error } = await this.sb.client.from('companies').upsert({
      id: company.id,
      created_at: company.created_at,
      name: company.name,
      industry: company.industry,
      location: company.location,
      address: company.address,
      website: company.website,
      linkedin_url: company.linkedin_url,
      notes: company.notes,
      status: company.status,
      applied_at: company.applied_at,
    });
    if (error) {
      console.error('CompanyService.upsert:', error);
      throw new Error(error.message || 'Company was not saved.');
    }

    try {
      if (company.tech_ids) await this.saveTechnologies(company.id, company.tech_ids);
    } finally {
      await this.load();
    }
  }

  /** Users without write access to companies can still apply, so a permission error is not raised. */
  async markApplied(id: string, appliedAt: string): Promise<void> {
    const changes = { status: 'applied' as const, applied_at: appliedAt };
    const { error } = await this.sb.client.from('companies').update(changes).eq('id', id);
    if (error && error.code !== RLS_VIOLATION) {
      console.error('CompanyService.markApplied:', error);
      throw new Error(error.message);
    }
    this._companies.update((list) => list.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  }

  async delete(id: string): Promise<void> {
    const { error: linkError } = await this.sb.client
      .from('company_technologies')
      .delete()
      .eq('company_id', id);
    if (linkError) {
      console.error('CompanyService.delete (technologies):', linkError);
      throw new Error(linkError.message);
    }

    const { error } = await this.sb.client.from('companies').delete().eq('id', id);
    if (error) {
      console.error('CompanyService.delete:', error);
      await this.load();
      throw new Error(error.message || 'Company was not deleted.');
    }
    this._companies.update((list) => list.filter((c) => c.id !== id));
  }

  getById(id: string): Company | undefined {
    return this._companies().find((c) => c.id === id);
  }

  isDuplicate(name: string, excludeId?: string): boolean {
    const wanted = name.trim().toLowerCase();
    return this._companies().some(
      (c) => c.name.trim().toLowerCase() === wanted && c.id !== excludeId,
    );
  }

  /** Changes only the links that differ, so a failed request cannot wipe the existing ones. */
  private async saveTechnologies(companyId: string, techIds: string[]): Promise<void> {
    const links = this.sb.client.from('company_technologies');
    const { data, error } = await links.select('technology_id').eq('company_id', companyId);
    if (error) throw new Error(`Technologies were not saved: ${error.message}`);

    const current = (data ?? []).map((link) => link.technology_id as string);
    const added = techIds.filter((id) => !current.includes(id));
    const removed = current.filter((id) => !techIds.includes(id));

    if (added.length) {
      const rows = added.map((id) => ({
        id: `${companyId}-${id}`,
        company_id: companyId,
        technology_id: id,
      }));
      const { error: insertError } = await this.sb.client.from('company_technologies').insert(rows);
      if (insertError) throw new Error(`Technologies were not saved: ${insertError.message}`);
    }
    if (removed.length) {
      const { error: deleteError } = await this.sb.client
        .from('company_technologies')
        .delete()
        .eq('company_id', companyId)
        .in('technology_id', removed);
      if (deleteError) throw new Error(`Technologies were not saved: ${deleteError.message}`);
    }
  }
}
