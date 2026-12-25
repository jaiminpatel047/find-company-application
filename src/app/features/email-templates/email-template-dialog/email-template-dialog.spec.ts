import { query, render, setupApp } from '../../../testing/setup';
import { EmailTemplateDialog } from './email-template-dialog';

describe('EmailTemplateDialog', () => {
  it('inserts a placeholder at the cursor', async () => {
    await setupApp({ template: { id: 'e1', name: 'n', subject: 's', body: 'Hi !' } });
    const fixture = await render(EmailTemplateDialog);
    const textarea = query<HTMLTextAreaElement>(fixture, 'textarea');
    textarea.setSelectionRange(3, 3);
    fixture.componentInstance['insertPlaceholder']('{{name}}', textarea);
    expect(fixture.componentInstance['body']()).toBe('Hi {{name}}!');
  });
});
