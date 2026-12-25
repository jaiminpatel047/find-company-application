import { render, setupApp, textOf } from '../../testing/setup';
import { Shell } from './shell';

describe('Shell', () => {
  it('hides admin pages from other users', async () => {
    const { supabase } = await setupApp();
    const fixture = await render(Shell);
    expect(textOf(fixture)).toContain('Users');
    supabase.userRole.set('user');
    await fixture.whenStable();
    expect(textOf(fixture)).not.toContain('Users');
    expect(textOf(fixture)).toContain('Applications');
  });
});
