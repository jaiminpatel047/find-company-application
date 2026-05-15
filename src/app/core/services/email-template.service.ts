import { Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { EmailTemplate } from '../models/email-template.model';

@Injectable({ providedIn: 'root' })
export class EmailTemplateService {

  private readonly _templates = signal<EmailTemplate[]>([]);
  readonly templates = this._templates.asReadonly();

  constructor(private sb: SupabaseService) {
    this.loadFromRemote();
  }

  // ---------- LOAD ----------
  async loadFromRemote(): Promise<void> {
    try {
      const { data, error } = await this.sb.client.from('email_templates').select('*').order('created_at', { ascending: false });

      if (error) {
        console.error(error);
        return;
      }

      this._templates.set((data || []) as EmailTemplate[]);

    } catch (err) {
      console.error(err);
    }
  }

  // ---------- CREATE / UPDATE ----------
  async upsert(t: EmailTemplate): Promise<void> {
    try {
debugger
      const { error } = await this.sb.client.from('email_templates').upsert(t);

      if (error) {
        console.error(error);
        return;
      }

      await this.loadFromRemote();

    } catch (err) {
      console.error(err);
    }
  }

  // ---------- DELETE ----------
  async delete(id: string): Promise<void> {
    try {

      const { error } = await this.sb.client.from('email_templates').delete().eq('id', id);

      if (error) {
        console.error(error);
        return;
      }

      this._templates.update(list => list.filter(t => t.id !== id));

    } catch (err) {
      console.error(err);
    }
  }

  // ---------- GET BY ID ----------
  getById(id: string): EmailTemplate | undefined {
    return this._templates().find(t => t.id === id);
  }
}