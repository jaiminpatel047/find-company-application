import { tables } from '../../../testing/fixtures';
import { render, setupApp } from '../../../testing/setup';
import { UserDialog } from './user-dialog';

describe('UserDialog', () => {
  it('can clear the address of a user', async () => {
    const { close } = await setupApp({ user: tables.users[0] });
    const dialog = (await render(UserDialog)).componentInstance;
    dialog['address'].set('');
    dialog['save']();
    expect(close.mock.calls[0][0].profile.address).toBe('');
  });
});
