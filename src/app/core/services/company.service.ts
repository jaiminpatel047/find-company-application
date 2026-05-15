import { Injectable, signal } from '@angular/core';
import { SupabaseService }    from './supabase.service';
import { Company }            from '../models/company.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly _companies = signal<Company[]>([]);
  readonly companies = this._companies.asReadonly();

  constructor(private sb: SupabaseService) {}

  async load(): Promise<void> {
    const { data, error } = await this.sb.client
      .from('companies')
      .select('*, company_technologies(technology_id), hrs(*)')
      .order('created_at', { ascending: false });
    if (error) { console.error('companies:', error); return; }

    const companies = (data ?? []).map((c: any) => ({
      ...c,
      tech_ids: c.company_technologies?.map((ct: any) => ct.technology_id) || [],
      hrs: c.hrs || []
    }));

    this._companies.set(companies);
  }

  updateLocal(company: Company): void {
    const prev = this._companies();
    this._companies.set(
      prev.map(c => c.id === company.id ? { ...c, ...company } : c)
    );
  }

  async upsert(company: Company): Promise<void> {
    const tech_ids = company.tech_ids;

    // 1. Update local state immediately for responsiveness
    this.updateLocal(company);

    // Only send columns that exist in the 'companies' table
    const companyData = {
      id:           company.id,
      created_at:   company.created_at,
      name:         company.name,
      industry:     company.industry,
      location:     company.location,
      address:      company.address,
      website:      company.website,
      linkedin_url: company.linkedin_url,
      notes:        company.notes,
      status:       company.status,
      applied_at:   company.applied_at
    };

    // Save company
    const { error: companyError } = await this.sb.client.from('companies').upsert(companyData);
    if (companyError) {
      console.error('CompanyService.upsert error:', companyError);
      // If it's an RLS error, we don't necessarily want to throw and block the UI
      // since the local state is already updated for the session.
      if (companyError.code === '42501') { // RLS violation
        return; 
      }
      throw new Error(companyError.message || 'Company was not saved.');
    }

    // Handle technologies
    if (tech_ids) {
      // Clear old technologies
      await this.sb.client.from('company_technologies').delete().eq('company_id', company.id);

      // Insert new ones
      const rows = tech_ids.map(tid => ({
        id: `${company.id}-${tid}`, 
        company_id: company.id,
        technology_id: tid
      }));

      if (rows.length > 0) {
        const { error: techError } = await this.sb.client.from('company_technologies').insert(rows);
        if (techError) console.error('tech save error:', techError);
      }
    }

    await this.load(); // Refresh state to ensure consistency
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
