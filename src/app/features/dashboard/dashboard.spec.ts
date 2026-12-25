import { render, setupApp, textOf } from '../../testing/setup';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  it('shows the totals', async () => {
    await setupApp();
    expect(textOf(await render(Dashboard))).toContain('11 companies tracked');
  });
});
