import { TestBed } from '@angular/core/testing';
import { setupBackend } from '../../testing/setup';
import { ApplicationService } from './application.service';

describe('ApplicationService', () => {
  it('does not show an application that was not saved', async () => {
    const sb = setupBackend();
    sb.failures.set('upsert applications', { message: 'denied', code: '42501' });
    const service = TestBed.inject(ApplicationService);
    await expect(
      service.upsert({
        id: 'a1',
        created_at: '',
        cid: 'c1',
        pos: 'Dev',
        date: '2026-01-01',
        status: 'Applied',
        hr: '',
        url: '',
        notes: '',
      }),
    ).rejects.toThrow('denied');
    expect(service.apps()).toEqual([]);
  });
});
