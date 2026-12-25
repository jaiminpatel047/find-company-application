import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { EmailTemplate } from '../models/email-template.model';

@Injectable({ providedIn: 'root' })
export class EmailTemplateService {
  private readonly sb = inject(SupabaseService);
  private readonly _templates = signal<EmailTemplate[]>([]);
  readonly templates = this._templates.asReadonly();

  async load(): Promise<void> {
    const { data, error } = await this.sb.client
      .from('email_templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('EmailTemplateService.load:', error);
      return;
    }
    this._templates.set((data ?? []) as EmailTemplate[]);
  }

  async upsert(template: EmailTemplate): Promise<void> {
    const { error } = await this.sb.client.from('email_templates').upsert(template);
    if (error) {
      console.error('EmailTemplateService.upsert:', error);
      throw new Error(error.message);
    }
    await this.load();
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.sb.client.from('email_templates').delete().eq('id', id);
    if (error) {
      console.error('EmailTemplateService.delete:', error);
      throw new Error(error.message);
    }
    this._templates.update((list) => list.filter((t) => t.id !== id));
  }

  clear(): void {
    this._templates.set([]);
  }
}
