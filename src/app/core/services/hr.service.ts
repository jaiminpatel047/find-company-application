import { Injectable, signal, inject } from '@angular/core';
import { SupabaseService }    from './supabase.service';
import { CompanyService }     from './company.service';
import { Hr }                 from '../models/hr.model';
import { HrContact }          from '../models/company.model';
import { todayIso }           from '../../shared/utils/color.util';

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

    this._hrs.set(data ?? []);
  }

  async replaceForCompany(companyId: string, contacts: HrContact[]): Promise<void> {
    const rows = contacts
      .filter(h => h.name)
      .map(h => ({
        id: h.id || crypto.randomUUID(),
        created_at: todayIso(),
        company_id: companyId,
        name: h.name,
        email: h.email,
        phone: h.phone,
        role: h.role,
        linkedin_url: h.linkedin_url,
      }));

    // Optimistic: Attach company info for immediate UI update
    const company = this.companySvc.getById(companyId);
    const rowsWithCompany = rows.map(r => ({
      ...r,
      company: company ? {
        id: company.id,
        name: company.name,
        industry: company.industry,
        location: company.location
      } : undefined
    }));

    const remaining = this._hrs().filter(h => h.company_id !== companyId);
    this._hrs.set([...rowsWithCompany, ...remaining] as any);

    const { error: deleteError } = await this.sb.client.from('hrs').delete().eq('company_id', companyId);
    if (deleteError) {
      console.error('HrService.replaceForCompany (delete):', deleteError);
      this.loadFromCompanies();
      throw new Error(deleteError.message);
    }

    if (!rows.length) return;

    const { error } = await this.sb.client.from('hrs').insert(rows);
    if (error) {
      console.error('HrService.replaceForCompany (insert):', error);
      await this.load();
      throw new Error(error.message);
    }
  }

  async deleteByCompany(companyId: string): Promise<void> {
    this._hrs.set(this._hrs().filter(h => h.company_id !== companyId));
    const { error } = await this.sb.client.from('hrs').delete().eq('company_id', companyId);
    if (error) {
      console.error('HrService.deleteByCompany:', error);
      this.loadFromCompanies();
      throw new Error(error.message);
    }
  }

  private loadFromCompanies(): void {
    const hrs = this.companySvc.companies().flatMap(company =>
      (company.hrs ?? []).filter(hr => hr.name).map((hr, index) => ({
        id: hr.id ?? `${company.id}-${index}`,
        created_at: company.created_at,
        company_id: company.id,
        name: hr.name,
        email: hr.email,
        phone: hr.phone,
        role: hr.role,
        linkedin_url: hr.linkedin_url,
        company: {
          id: company.id,
          name: company.name,
          industry: company.industry,
          location: company.location,
        },
      }))
    );

    this._hrs.set(hrs as any);
  }
}
