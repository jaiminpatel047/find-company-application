import { matchesLocation, splitLocation, usesTechnology } from './company.util';

describe('company utils', () => {
  it('splits "Area, City"', () => {
    expect(splitLocation('SG Highway, Ahmedabad')).toEqual({
      area: 'SG Highway',
      city: 'Ahmedabad',
    });
    expect(splitLocation('Surat')).toEqual({ area: '', city: 'Surat' });
  });

  it('matches whole parts, not substrings', () => {
    expect(matchesLocation('SG Highway, Ahmedabad', 'ahmedabad', 'SG Highway')).toBe(true);
    expect(matchesLocation('Surat Road, Ahmedabad', 'Surat')).toBe(false);
  });

  it('matches technology by id or by the older industry name', () => {
    const tech = { id: 't1', name: 'React', category: 'Framework' as const, created_at: '' };
    expect(usesTechnology({ industry: 'Angular', tech_ids: ['t2', 't1'] }, tech)).toBe(true);
    expect(usesTechnology({ industry: 'react', tech_ids: [] }, tech)).toBe(true);
    expect(usesTechnology({ industry: '', tech_ids: [] }, undefined)).toBe(false);
  });
});
