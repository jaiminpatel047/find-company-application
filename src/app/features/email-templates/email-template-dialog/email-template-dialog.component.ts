import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { EmailTemplate } from '../../../core/models/email-template.model';

export interface EmailTemplateDialogData {
  template: EmailTemplate | null;
}

@Component({
  selector: 'app-email-template-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule,MatFormFieldModule, MatInputModule, MatIconModule, MatTooltipModule,MatDividerModule],
  templateUrl: './email-template-dialog.component.html',
  styleUrl: './email-template-dialog.component.scss'
})

export class EmailTemplateDialogComponent {
  tplName = '';
  tplSubject = '';
  tplBody = '';

  readonly PLACEHOLDERS = [
    { label: '{{name}}',    hint: 'Your name' },
    { label: '{{email}}',   hint: 'Your email' },
    { label: '{{phone}}',   hint: 'Your phone' },
    { label: '{{company}}', hint: 'Target company name' },
    { label: '{{techs}}',   hint: 'Technologies' },
  ];

  readonly subjectPlaceholder = 'Application for {{techs}} role';
  readonly bodyPlaceholder    = 'Dear Hiring Team,\n\nI am {{name}}...';

  get isEdit(): boolean { return !!this.data.template; }

  constructor(
    public dialogRef: MatDialogRef<EmailTemplateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: EmailTemplateDialogData
  ) {
    if (this.data.template) {
      this.tplName = this.data.template.name;
      this.tplSubject = this.data.template.subject;
      this.tplBody = this.data.template.body;
    } else {
      this.tplBody = `Dear Hiring Team,\n\nI am {{name}} and I'm interested in opportunities at {{company}}.\n\nYou can reach me at:\nEmail: {{email}}\nPhone: {{phone}}\n\nI have experience with {{techs}}.\n\nBest regards,\n{{name}}`;
    }
  }

  insertPlaceholder(ph: string): void {
    this.tplBody += ph;
  }

  save(): void {
    if (!this.tplName.trim() || !this.tplSubject.trim() || !this.tplBody.trim()) return;

    const result: EmailTemplate = {
      // preserve id & created_at when editing so upsert updates instead of inserting
      ...(this.data.template?.id       ? { id: this.data.template.id }             : {}),
      ...(this.data.template?.created_at ? { created_at: this.data.template.created_at } : {}),
      name:    this.tplName.trim(),
      subject: this.tplSubject.trim(),
      body:    this.tplBody.trim(),
    };

    this.dialogRef.close(result);
  }
}
