import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EmailTemplate } from '../../../core/models/email-template.model';

export interface EmailTemplateDialogData {
  template: EmailTemplate | null;
}

const DEFAULT_BODY = `Dear Hiring Team,

I am {{name}} and I'm interested in opportunities at {{company}}.

You can reach me at:
Email: {{email}}
Phone: {{phone}}

I have experience with {{techs}}.

Best regards,
{{name}}`;

@Component({
  selector: 'app-email-template-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatTooltipModule,
  ],
  templateUrl: './email-template-dialog.html',
  styleUrl: './email-template-dialog.scss',
})
export class EmailTemplateDialog {
  private readonly dialogRef =
    inject<MatDialogRef<EmailTemplateDialog, EmailTemplate>>(MatDialogRef);
  private readonly template = inject<EmailTemplateDialogData>(MAT_DIALOG_DATA).template;

  protected readonly placeholders = [
    { label: '{{name}}', hint: 'Your name' },
    { label: '{{email}}', hint: 'Your email' },
    { label: '{{phone}}', hint: 'Your phone' },
    { label: '{{company}}', hint: 'Target company name' },
    { label: '{{techs}}', hint: 'Technologies' },
  ];
  protected readonly subjectPlaceholder = 'Application for {{techs}} role';
  protected readonly bodyPlaceholder = 'Dear Hiring Team,\n\nI am {{name}}...';

  protected readonly isEdit = !!this.template;
  protected readonly name = signal(this.template?.name ?? '');
  protected readonly subject = signal(this.template?.subject ?? '');
  protected readonly body = signal(this.template?.body ?? DEFAULT_BODY);
  protected readonly isValid = computed(
    () => !!(this.name().trim() && this.subject().trim() && this.body().trim()),
  );

  /** Inserts at the cursor, or replaces the selected text. */
  protected insertPlaceholder(placeholder: string, textarea: HTMLTextAreaElement): void {
    const { selectionStart, selectionEnd } = textarea;
    this.body.update(
      (body) => body.slice(0, selectionStart) + placeholder + body.slice(selectionEnd),
    );
  }

  protected save(): void {
    if (!this.isValid()) return;
    this.dialogRef.close({
      ...this.template,
      name: this.name().trim(),
      subject: this.subject().trim(),
      body: this.body().trim(),
    });
  }
}
