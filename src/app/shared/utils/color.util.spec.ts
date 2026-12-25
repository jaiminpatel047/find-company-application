import { initialsFromName } from './color.util';

it('builds initials from names with extra spaces', () => {
  expect(initialsFromName('  tata   consultancy services')).toBe('TC');
});
