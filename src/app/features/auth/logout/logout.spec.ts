import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ApplicationService } from '../../../core/services/application.service';
import { query, setupApp } from '../../../testing/setup';
import { Logout } from './logout';

describe('Logout', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('counts down on screen after signing out, then opens login', async () => {
    const { supabase } = await setupApp();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Logout);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(2100);
    expect(query(fixture, 'strong').textContent).toBe('3');
    expect(supabase.signedOut).toBe(true);
    expect(TestBed.inject(ApplicationService).apps()).toEqual([]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
