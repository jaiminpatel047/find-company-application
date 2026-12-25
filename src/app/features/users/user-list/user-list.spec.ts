import { render, setupApp, textOf } from '../../../testing/setup';
import { UserList } from './user-list';

describe('UserList', () => {
  it('lists users', async () => {
    await setupApp();
    expect(textOf(await render(UserList))).toContain('Asha Rao');
  });
});
