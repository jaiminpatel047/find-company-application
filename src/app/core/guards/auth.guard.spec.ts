import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { setupBackend } from '../../testing/setup';
import { adminGuard } from './auth.guard';

describe('adminGuard', () => {
  it('lets only admins through adminGuard', async () => {
    const sb = setupBackend();
    const run = () => TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    expect(await run()).toBe(true);
    sb.userRole.set('user');
    expect(TestBed.inject(Router).serializeUrl((await run()) as never)).toBe(
      '/dashboard/companies',
    );
  });
});
