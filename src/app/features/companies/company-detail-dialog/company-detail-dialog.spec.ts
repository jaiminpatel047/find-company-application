import { company, tables } from '../../../testing/fixtures';
import { render, setupApp } from '../../../testing/setup';
import { CompanyDetailDialog } from './company-detail-dialog';

describe('CompanyDetailDialog', () => {
  it('links to websites saved without https://', async () => {
    await setupApp({ company, color: 'var(--mint)', techs: tables.technologies });
    const fixture = await render(CompanyDetailDialog);
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')].map((a) =>
      a.getAttribute('href'),
    );
    expect(links).toEqual(['https://linkedin.com/in/mira', 'https://acme.test']);
  });
});
