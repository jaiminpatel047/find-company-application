import { render, setupApp, textOf } from '../../testing/setup';
import { LocationList } from './location-list';

describe('LocationList', () => {
  it('lists locations', async () => {
    await setupApp();
    expect(textOf(await render(LocationList))).toContain('SG Highway');
  });
});
