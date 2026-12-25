import { query, render, setupApp } from '../../testing/setup';
import { Profile } from './profile';

describe('Profile', () => {
  it('fills the form without any user interaction', async () => {
    await setupApp();
    const fixture = await render(Profile);
    expect(query<HTMLInputElement>(fixture, '#profile-first-name').value).toBe('Asha');
  });
});
