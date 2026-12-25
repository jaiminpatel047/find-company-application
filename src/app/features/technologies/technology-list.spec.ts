import { render, setupApp, textOf } from '../../testing/setup';
import { TechnologyList } from './technology-list';

describe('TechnologyList', () => {
  it('lists technologies', async () => {
    await setupApp();
    expect(textOf(await render(TechnologyList))).toContain('React');
  });
});
