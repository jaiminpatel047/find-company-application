import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { Company } from '../../../core/models/company.model';
import { EmailTemplateService } from '../../../core/services/email-template.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { TechnologyService } from '../../../core/services/technology.service';

export interface ApplyDialogData {
  company: Company;
}

export interface ApplyDialogResult {
  hrName: string;
  hrEmail: string;
}

@Component({
  selector: 'app-apply-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
  ],
  templateUrl: './apply-dialog.html',
  styleUrl: './apply-dialog.scss',
})
export class ApplyDialog {
  private readonly ref = inject<MatDialogRef<ApplyDialog, ApplyDialogResult>>(MatDialogRef);
  private readonly techSvc = inject(TechnologyService);
  private readonly profile = inject(SupabaseService).userProfile;

  protected readonly company = inject<ApplyDialogData>(MAT_DIALOG_DATA).company;
  protected readonly templates = inject(EmailTemplateService).templates;

  protected readonly hrEmails = this.company.hrs
    .filter((hr) => !!hr.email?.trim())
    .map((hr) => ({ email: hr.email.trim(), name: hr.name || hr.email.trim() }));

  protected readonly applicantName = linkedSignal(() => {
    const profile = this.profile();
    return profile ? `${profile.first_name} ${profile.last_name}`.trim() : '';
  });
  protected readonly applicantEmail = linkedSignal(() => this.profile()?.email ?? '');
  protected readonly applicantPhone = linkedSignal(() => this.profile()?.phone ?? '');

  protected readonly selectedHrEmail = signal(this.hrEmails[0]?.email ?? '');
  /** Preselects the template when there is only one. */
  protected readonly selectedTemplateId = linkedSignal(() => {
    const templates = this.templates();
    return templates.length === 1 ? (templates[0].id ?? '') : '';
  });

  protected readonly selectedTemplate = computed(() =>
    this.templates().find((t) => t.id === this.selectedTemplateId()),
  );
  protected readonly previewSubject = computed(() =>
    this.fillPlaceholders(this.selectedTemplate()?.subject ?? ''),
  );
  protected readonly previewBody = computed(() =>
    this.fillPlaceholders(this.selectedTemplate()?.body ?? ''),
  );
  protected readonly isReady = computed(
    () =>
      !!(
        this.applicantName().trim() &&
        this.applicantEmail().trim() &&
        this.selectedTemplate() &&
        this.selectedHrEmail()
      ),
  );

  protected sendMail(): void {
    if (!this.isReady()) return;

    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: this.selectedHrEmail(),
      su: this.previewSubject(),
      body: this.previewBody(),
    });
    window.open(`https://mail.google.com/mail/?${params}`, '_blank', 'noopener');

    const hrEmail = this.selectedHrEmail();
    this.ref.close({
      hrEmail,
      hrName: this.hrEmails.find((hr) => hr.email === hrEmail)?.name ?? '',
    });
  }

  protected cancel(): void {
    this.ref.close();
  }

  private fillPlaceholders(text: string): string {
    const techs = this.techSvc.namesOf(this.company.tech_ids);
    const values: Record<string, string> = {
      name: this.applicantName() || '[Your Name]',
      email: this.applicantEmail() || '[Your Email]',
      phone: this.applicantPhone() || '[Your Phone]',
      company: this.company.name || '[Company]',
      techs: techs.join(', ') || this.company.industry || '',
    };
    return text.replace(
      /\{\{(name|email|phone|company|techs)\}\}/gi,
      (_, key: string) => values[key.toLowerCase()],
    );
  }
}
