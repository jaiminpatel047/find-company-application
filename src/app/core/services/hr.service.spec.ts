import { TestBed } from '@angular/core/testing';
import { setupBackend } from '../../testing/setup';
import { HrService } from './hr.service';

describe('HrService.replaceForCompany', () => {
  const contact = { name: 'Asha', email: '', phone: '', role: '' };
  const tables = {
    hrs: [
      { id: 'h1', created_at: '2025-05-05' },
      { id: 'h2', created_at: '2025-06-06' },
    ],
  };

  it('keeps ids and created_at, and deletes removed contacts last', async () => {
    const sb = setupBackend(tables);
    await TestBed.inject(HrService).replaceForCompany('c1', [{ ...contact, id: 'h1' }, contact]);

    expect(sb.writes()).toEqual(['upsert hrs', 'delete hrs']);
    const rows = sb.find('upsert', 'hrs')!.payload as { id: string; created_at: string }[];
    expect(rows[0]).toMatchObject({ id: 'h1', created_at: '2025-05-05' });
    expect(rows[1].id).toBeTruthy();
    expect(sb.find('delete', 'hrs')!.filters).toEqual([['id', ['h2']]]);
  });

  it('deletes nothing when saving fails', async () => {
    const sb = setupBackend(tables);
    sb.failures.set('upsert hrs', { message: 'offline' });
    await expect(TestBed.inject(HrService).replaceForCompany('c1', [contact])).rejects.toThrow(
      'offline',
    );
    expect(sb.writes()).toEqual(['upsert hrs']);
  });
});
