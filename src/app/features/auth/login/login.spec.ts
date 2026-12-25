import { render, setupApp, textOf } from '../../../testing/setup';
import { Login } from './login';

describe('Login', () => {
  it('shows the sign in form', async () => {
    await setupApp();
    expect(textOf(await render(Login))).toContain('Sign in');
  });
});
