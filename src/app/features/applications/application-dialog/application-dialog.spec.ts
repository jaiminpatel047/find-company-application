import { application, company } from '../../../testing/fixtures';
import { query, render, setupApp } from '../../../testing/setup';
import { ApplicationDialog } from './application-dialog';

describe('ApplicationDialog', () => {
  it('shows the date of an application saved with a timestamp', async () => {
    await setupApp({ application, companies: [company] });
    const fixture = await render(ApplicationDialog);
    expect(query<HTMLInputElement>(fixture, 'input[type=date]').value).toBe('2026-01-02');
  });
});
