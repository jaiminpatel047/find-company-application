import { company, tables } from '../../../testing/fixtures';
import { clickButton, render, setupApp, textOf } from '../../../testing/setup';
import { CompanyDialog } from './company-dialog';

describe('CompanyDialog', () => {
  it('keeps HR ids and requires a name for contacts with details', async () => {
    const { close } = await setupApp({
      company,
      techs: tables.technologies,
      locations: tables.locations,
    });
    const fixture = await render(CompanyDialog);
    const dialog = fixture.componentInstance;

    dialog['addHr']();
    dialog['hrs'].at(1).patchValue({ email: 'x@acme.test' });
    clickButton(fixture, 'Save');
    expect(close).not.toHaveBeenCalled();
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Name is required');

    dialog['hrs'].at(1).patchValue({ linkedin_url: 'https://linkedin.com/in/ravi-shah-12ab' });
    dialog['suggestHrName'](1);
    dialog['hrs'].at(0).patchValue({ linkedin_url: 'https://linkedin.com/in/someone-else' });
    dialog['suggestHrName'](0);
    clickButton(fixture, 'Save');
    const saved = close.mock.calls[0][0];
    expect(saved.location).toBe('SG Highway, Ahmedabad');
    expect(saved.hrs.map((h: { id: string; name: string }) => [h.id, h.name])).toEqual([
      ['h1', 'Mira'],
      ['', 'Ravi Shah'],
    ]);
  });
});
