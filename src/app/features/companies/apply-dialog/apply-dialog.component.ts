import { Component, Inject, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Company } from '../../../core/models/company.model';
import { EmailTemplate } from '../../../core/models/email-template.model';
import { EmailTemplateService } from '../../../core/services/email-template.service';

export interface ApplyDialogData {
  company: Company;
}

export interface ApplyDialogResult {
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  mailto: string;
}

@Component({
  selector: 'app-apply-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatInputModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatIconModule, MatDividerModule, MatTooltipModule,],
  templateUrl: './apply-dialog.component.html',
  styleUrl: './apply-dialog.component.scss',
})
export class ApplyDialogComponent implements OnInit {
  readonly tplSvc = inject(EmailTemplateService);

  // ── applicant info ──
  applicantName = '';
  applicantEmail = '';
  applicantPhone = '';

  // ── template selection ──
  selectedTemplateId = '';

  // ── derived ──
  get company(): Company { return this.data.company; }

  get templates(): EmailTemplate[] { return this.tplSvc.templates(); }

  get selectedTemplate(): EmailTemplate | undefined {
    return this.tplSvc.getById(this.selectedTemplateId);
  }

  get previewSubject(): string {
    if (!this.selectedTemplate) return '';
    return this.fillPlaceholders(this.selectedTemplate.subject);
  }

  get previewBody(): string {
    if (!this.selectedTemplate) return '';
    return this.fillPlaceholders(this.selectedTemplate.body);
  }

  get hrEmail(): string {
    return this.company.hrs?.find(h => h.email)?.email ?? '';
  }

  get isReady(): boolean {
    return !!(this.applicantName.trim() && this.applicantEmail.trim() && this.selectedTemplateId);
  }

  constructor(
    public ref: MatDialogRef<ApplyDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ApplyDialogData,
  ) { }

  ngOnInit(): void {
    // Pre-select first template if only one exists
    const list = this.tplSvc.templates();
    if (list.length === 1 && list[0].id) {
      this.selectedTemplateId = list[0].id;
    }
  }

  private fillPlaceholders(text: string): string {
    const techs = (this.company.tech_ids ?? []).join(', ') || this.company.industry || '';

    return text.replace(/\{\{name\}\}/gi, this.applicantName || '[Your Name]')
      .replace(/\{\{email\}\}/gi, this.applicantEmail || '[Your Email]')
      .replace(/\{\{phone\}\}/gi, this.applicantPhone || '[Your Phone]')
      .replace(/\{\{company\}\}/gi, this.company.name || '[Company]')
      .replace(/\{\{techs\}\}/gi, techs);
  }

  sendMail(): void {
    if (!this.isReady) return;

    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: this.hrEmail,
      su: this.previewSubject,
      body: this.previewBody,
    });

    const gmailUrl = `https://mail.google.com/mail/?${params.toString()}`;

    window.open(gmailUrl, '_blank');

    this.ref.close({
      applicantName: this.applicantName,
      applicantEmail: this.applicantEmail,
      applicantPhone: this.applicantPhone,
      mailto: gmailUrl,
    } as ApplyDialogResult);
  }

  cancel(): void { this.ref.close(); }
}
