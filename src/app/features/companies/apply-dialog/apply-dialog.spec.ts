import { company } from '../../../testing/fixtures';
import { render, setupApp, textOf } from '../../../testing/setup';
import { ApplyDialog } from './apply-dialog';

describe('ApplyDialog', () => {
  it('puts technology names in the email', async () => {
    const { close } = await setupApp({ company });
    const fixture = await render(ApplyDialog);
    expect(fixture.componentInstance['previewSubject']()).toBe('React, Node at Company 0');
    expect(textOf(fixture)).toContain('I am Asha Rao');

    vi.spyOn(window, 'open').mockReturnValue(null);
    fixture.componentInstance['sendMail']();
    expect(close).toHaveBeenCalledWith({ hrName: 'Mira', hrEmail: 'mira@acme.test' });
  });
});
