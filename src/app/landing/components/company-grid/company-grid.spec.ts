import { TechnologyService } from '../../../core/services/technology.service';
import { TestBed } from '@angular/core/testing';
import { clickButton, query, render, setupApp, textOf } from '../../../testing/setup';
import { CompanyGrid } from './company-grid';

describe('CompanyGrid', () => {
  it('counts the companies', async () => {
    await setupApp();
    expect(textOf(await render(CompanyGrid))).toContain('11 companies');
  });

  it('filters by a city tile and clears it on the second click', async () => {
    const { supabase } = await setupApp();
    supabase.tables['companies'] = [
      ...supabase.tables['companies'].map((c) => ({ ...c, location: 'Sarkhej, Ahmedabad' })),
      { ...supabase.tables['companies'][0], id: 'surat', location: 'Nanpura, Surat' },
    ];
    supabase.tables['locations'] = [
      { id: '1', city: 'Ahmedabad', area: 'Sarkhej' },
      { id: '2', city: 'Surat', area: 'Nanpura' },
    ];
    const fixture = await render(CompanyGrid);
    const heading = () => query(fixture, '.results-title').textContent?.trim();
    const surat = query<HTMLButtonElement>(fixture, '.city:nth-child(2)');
    expect(surat.textContent).toContain('Surat');

    surat.click();
    await fixture.whenStable();
    expect(heading()).toBe('1 company');

    surat.click();
    await fixture.whenStable();
    expect(heading()).toBe('12 companies');
  });

  it('shows the first technologies until more are asked for', async () => {
    const { supabase } = await setupApp();
    supabase.tables['technologies'] = Array.from({ length: 12 }, (_, i) => ({
      id: 'tech' + i,
      name: 'Tech ' + i,
    }));
    await TestBed.inject(TechnologyService).load();
    const fixture = await render(CompanyGrid);
    expect(textOf(fixture)).not.toContain('Tech 11');

    clickButton(fixture, 'More technologies');
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Tech 11');
  });
});
