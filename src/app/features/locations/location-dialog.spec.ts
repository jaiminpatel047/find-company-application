import { render, setupApp, textOf } from '../../testing/setup';
import { LocationDialog } from './location-dialog';

describe('LocationDialog', () => {
  it('renders', async () => {
    await setupApp({ location: null });
    expect(textOf(await render(LocationDialog))).toContain('Add location');
  });
});
