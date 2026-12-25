import { query, render, setupApp, textOf, typeInto } from '../../../testing/setup';
import { CompanyList } from './company-list';

describe('CompanyList', () => {
  it('shows technologies and HR names', async () => {
    await setupApp();
    const text = textOf(await render(CompanyList));
    expect(text).toContain('Company 0');
    expect(text).toContain('React');
    expect(text).toContain('+1');
    expect(text).toContain('Mira');
  });

  it('goes back to the first page when searching', async () => {
    await setupApp();
    const fixture = await render(CompanyList);
    query<HTMLButtonElement>(fixture, '.mat-mdc-paginator-navigation-next').click();
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('10 – 11 of 11');
    await typeInto(fixture, query(fixture, '.search-field input'), 'company');
    expect(textOf(fixture)).toContain('1 – 9 of 11');
  });
});
