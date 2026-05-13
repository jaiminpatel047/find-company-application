import { Component, inject }  from '@angular/core';
import { MatCardModule }      from '@angular/material/card';
import { MatTableModule }     from '@angular/material/table';
import { MatIconModule }      from '@angular/material/icon';
import { CompanyService }     from '../../core/services/company.service';
import { ApplicationService } from '../../core/services/application.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Application, AppStatus } from '../../core/models/application.model';
import { daysAgo }            from '../../shared/utils/color.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatCardModule, MatTableModule, MatIconModule, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly companySvc = inject(CompanyService);
  private readonly appSvc     = inject(ApplicationService);

  readonly recentCols = ['company', 'position', 'status'];
  readonly awaitCols  = ['company', 'status', 'days'];
  readonly daysAgo    = daysAgo;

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