import { render, setupApp, textOf } from '../../testing/setup';
import { TechnologyDialog } from './technology-dialog';

describe('TechnologyDialog', () => {
  it('renders', async () => {
    await setupApp({ tech: null });
    expect(textOf(await render(TechnologyDialog))).toContain('Add technology');
  });
});
