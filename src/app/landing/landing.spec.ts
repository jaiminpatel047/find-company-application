import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { render, setupApp } from '../testing/setup';
import { Landing } from './landing';

describe('Landing', () => {
  it('opens login with Ctrl+L only', async () => {
    await setupApp();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await render(Landing);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'l' }));
    expect(navigate).not.toHaveBeenCalled();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', ctrlKey: true }));
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
