import { TestBed } from '@angular/core/testing';
import { setupBackend } from '../../testing/setup';
import { EmailTemplateService } from './email-template.service';

describe('EmailTemplateService', () => {
  it('raises email template errors', async () => {
    const sb = setupBackend();
    sb.failures.set('upsert email_templates', { message: 'denied' });
    await expect(
      TestBed.inject(EmailTemplateService).upsert({ name: 'a', subject: 'b', body: 'c' }),
    ).rejects.toThrow('denied');
  });
});
