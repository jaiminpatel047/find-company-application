import { render, setupApp, textOf } from '../../../testing/setup';
import { HrList } from './hr-list';

describe('HrList', () => {
  it('lists HR contacts', async () => {
    await setupApp();
    expect(textOf(await render(HrList))).toContain('mira@acme.test');
  });

  it('finds contacts by a secondary technology', async () => {
    await setupApp();
    const list = (await render(HrList)).componentInstance;
    list['industryFilter'].set('t2');
    expect(list['filtered']().length).toBe(1);
  });
});
