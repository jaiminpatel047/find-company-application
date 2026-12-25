import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { CompanyService } from '../../core/services/company.service';
import { ApplicationService } from '../../core/services/application.service';
import { AppStatus } from '../../core/models/application.model';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { dayColor, daysAgo, parseDate } from '../../shared/utils/date.util';

const PREVIEW_SIZE = 6;

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCardModule, MatTableModule, StatusBadge],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly companySvc = inject(CompanyService);
  private readonly appSvc = inject(ApplicationService);

  protected readonly recentCols = ['company', 'position', 'status'];
  protected readonly awaitCols = ['company', 'status', 'days'];
  protected readonly daysAgo = daysAgo;
  protected readonly dayColor = dayColor;

  protected readonly statCards = computed(() => {
    const apps = this.appSvc.apps();
    const count = (status: AppStatus) => apps.filter((a) => a.status === status).length;
    const totalDays = apps.reduce((sum, a) => sum + daysAgo(a.date), 0);
    const hired = count('Hired');
    return [
      {
        label: 'Total applied',
        value: apps.length,
        hint: `${this.companySvc.companies().length} companies tracked`,
      },
      {
        label: 'In interview',
        value: count('Interview'),
        hint: 'Active rounds',
      },
      {
        label: 'Offers & hires',
        value: count('Offered') + hired,
        hint: `${hired} hired`,
      },
      {
        label: 'Avg days pending',
        value: apps.length ? Math.round(totalDays / apps.length) : 0,
        hint: 'Per application',
      },
    ];
  });

  protected readonly recent = computed(() =>
    [...this.appSvc.apps()]
      .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
      .slice(0, PREVIEW_SIZE),
  );

  protected readonly awaiting = computed(() =>
    this.appSvc
      .apps()
      .filter((a) => a.status === 'Applied' || a.status === 'Interview')
      .sort((a, b) => daysAgo(b.date) - daysAgo(a.date))
      .slice(0, PREVIEW_SIZE),
  );

  protected companyName(cid: string): string {
    return this.companySvc.getById(cid)?.name ?? '?';
  }
}
