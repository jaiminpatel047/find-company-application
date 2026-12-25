import { render, setupApp, textOf } from '../../../testing/setup';
import { EmailTemplateList } from './email-template-list';

describe('EmailTemplateList', () => {
  it('lists templates', async () => {
    await setupApp();
    expect(textOf(await render(EmailTemplateList))).toContain('Intro');
  });
});
