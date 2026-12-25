import { TestBed } from '@angular/core/testing';
import { setupBackend } from '../../testing/setup';
import { Company } from '../models/company.model';
import { CompanyService } from './company.service';

const company: Company = {
  id: 'c1',
  created_at: '2026-01-01',
  name: 'Acme',
  industry: 'React',
  tech_ids: ['t1', 't3'],
  location: 'Surat',
  website: '',
  notes: '',
  hrs: [],
};

describe('CompanyService', () => {
  it('only changes technology links that differ', async () => {
    const sb = setupBackend({
      company_technologies: [{ technology_id: 't1' }, { technology_id: 't2' }],
    });
    await TestBed.inject(CompanyService).upsert(company);

    expect(sb.find('insert', 'company_technologies')!.payload).toEqual([
      { id: 'c1-t3', company_id: 'c1', technology_id: 't3' },
    ]);
    expect(sb.find('delete', 'company_technologies')!.filters).toContainEqual([
      'technology_id',
      ['t2'],
    ]);
  });

  it('reports a failed technology save', async () => {
    const sb = setupBackend();
    sb.failures.set('insert company_technologies', { message: 'denied' });
    await expect(TestBed.inject(CompanyService).upsert(company)).rejects.toThrow('denied');
  });

  it('asks for all columns only when signed in', async () => {
    const sb = setupBackend({ companies: [{ id: 'c1', name: 'Acme' }] });
    const service = TestBed.inject(CompanyService);
    await service.load();
    expect(sb.find('select', 'companies')!.columns).toMatch(/^\*,/);

    sb.calls.length = 0;
    sb.signedIn = false;
    await service.load();
    const columns = sb.find('select', 'companies')!.columns!;
    expect(columns).toMatch(/^id, /);
    expect(columns).not.toMatch(/^\*|notes|status|applied_at/);
    expect(service.companies()[0].notes).toBe('');
  });

  it('flags a failed load', async () => {
    const sb = setupBackend();
    sb.failures.set('select companies', { message: 'offline' });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = TestBed.inject(CompanyService);
    await service.load();
    expect(service.loadFailed()).toBe(true);
  });
});
