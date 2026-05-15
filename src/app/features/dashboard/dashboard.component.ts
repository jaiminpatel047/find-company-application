import { Component, inject, signal } from '@angular/core';
import { CommonModule }        from '@angular/common';
import { FormsModule }         from '@angular/forms';
import { MatCardModule }       from '@angular/material/card';
import { MatTableModule }      from '@angular/material/table';
import { MatIconModule }       from '@angular/material/icon';
import { MatButtonModule }     from '@angular/material/button';
import { MatInputModule }      from '@angular/material/input';
import { MatFormFieldModule }  from '@angular/material/form-field';
import { MatTooltipModule }    from '@angular/material/tooltip';
import { MatDividerModule }    from '@angular/material/divider';
import { CompanyService }      from '../../core/services/company.service';
import { ApplicationService }  from '../../core/services/application.service';
import { EmailTemplateService } from '../../core/services/email-template.service';
import { EmailTemplate }       from '../../core/models/email-template.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Application, AppStatus } from '../../core/models/application.model';
import { daysAgo }             from '../../shared/utils/color.util';
import { showSuccess, showError, confirmDelete } from '../../shared/utils/alert.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatTableModule, MatIconModule, MatButtonModule,
    MatInputModule, MatFormFieldModule, MatTooltipModule, MatDividerModule,
    StatusBadgeComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl:    './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly companySvc = inject(CompanyService);
  private readonly appSvc     = inject(ApplicationService);
  readonly tplSvc             = inject(EmailTemplateService);

  readonly recentCols = ['company', 'position', 'status'];
  readonly awaitCols  = ['company', 'status', 'days'];
  readonly daysAgo    = daysAgo;

  // ── stats ──
  get stats() {
    const apps = this.appSvc.apps();
    const by: Record<AppStatus, number> = { Applied: 0, Interview: 0, Offered: 0, Rejected: 0, Hired: 0 };
    apps.forEach(a => by[a.status] = (by[a.status] ?? 0) + 1);
    const avg = apps.length
      ? Math.round(apps.reduce((s, a) => s + daysAgo(a.date), 0) / apps.length) : 0;
    return { total: apps.length, ...by, avg, companies: this.companySvc.companies().length };
  }

  get recent(): Application[] {
    return [...this.appSvc.apps()]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }

  get awaiting(): Application[] {
    return this.appSvc.apps()
      .filter(a => a.status === 'Applied' || a.status === 'Interview')
      .sort((a, b) => daysAgo(b.date) - daysAgo(a.date))
      .slice(0, 6);
  }

  companyName(cid: string): string { return this.companySvc.getById(cid)?.name ?? '?'; }

  dayColor(date: string): string {
    const d = daysAgo(date);
    return d > 30 ? 'var(--g-red)' : d > 14 ? 'var(--g-yellow)' : 'var(--muted)';
  }

}