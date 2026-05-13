import { Component, inject, OnInit }          from '@angular/core';
import { FormsModule }                from '@angular/forms';
import { MatTableModule }             from '@angular/material/table';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { MatSelectModule }            from '@angular/material/select';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatInputModule }             from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatChipsModule }             from '@angular/material/chips';
import { MatTooltipModule }           from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent }                  from '@angular/material/paginator';
import { DatePipe }                      from '@angular/common';
import { Subject }                       from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApplicationService }         from '../../../core/services/application.service';
import { CompanyService }             from '../../../core/services/company.service';
import { Application, AppStatus }     from '../../../core/models/application.model';
import { ApplicationDialogComponent, ApplicationDialogData }      from '../application-dialog/application-dialog.component';
import { StatusUpdateDialogComponent, StatusUpdateDialogData }     from '../status-update-dialog/status-update-dialog.component';
import { StatusBadgeComponent }       from '../../../shared/components/status-badge/status-badge.component';
import { colorFromName, initialsFromName, daysAgo }                    from '../../../shared/utils/color.util';
import { InitialsPipe }               from '../../../shared/pipes/initials.pipe';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

type SortOption = 'recent' | 'oldest' | 'days';

@Component({
  selector: 'app-application-list',
  standalone: true,
  imports: [
    FormsModule, InitialsPipe,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatInputModule,
    MatDialogModule, MatChipsModule, MatTooltipModule,
    MatPaginatorModule, StatusBadgeComponent, DatePipe,
  ],
  templateUrl: './application-list.component.html',
})
export class ApplicationListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  readonly appSvc         = inject(ApplicationService);
  readonly companySvc     = inject(CompanyService);

  readonly colorFromName    = colorFromName;
  readonly initialsFromName = initialsFromName;
  readonly daysAgo          = daysAgo;

  readonly statuses: (AppStatus | '')[] = ['', 'Applied', 'Interview', 'Offered', 'Rejected', 'Hired'];
  readonly displayedColumns = ['company', 'date', 'days', 'status', 'hr', 'actions'];

  search        = '';
  private searchSubject = new Subject<string>();

  statusFilter: AppStatus | '' = 'Applied';
  sort: SortOption = 'recent';
  pageIndex     = 0;
  pageSize      = 9;

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(val => {
      this.search = val;
      this.pageIndex = 0;
    });
  }

  onSearch(val: string): void {
    this.searchSubject.next(val);
  }

  get filtered(): Application[] {
    const q = this.search.toLowerCase();
    return this.appSvc.apps()
      .filter(a => {
        const cn = (this.companySvc.getById(a.cid)?.name ?? '').toLowerCase();
        return (cn.includes(q) || a.pos.toLowerCase().includes(q))
          && (!this.statusFilter || a.status === this.statusFilter);
      })
      .sort((a, b) => {
        if (this.sort === 'recent')  return new Date(b.date).getTime() - new Date(a.date).getTime();
        if (this.sort === 'oldest')  return new Date(a.date).getTime() - new Date(b.date).getTime();
        return daysAgo(b.date) - daysAgo(a.date); // 'days'
      });
  }

  get pageSlice(): Application[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  companyName(cid: string): string { return this.companySvc.getById(cid)?.name ?? 'Unknown'; }

  dayColor(date: string): string {
    const d = daysAgo(date);
    return d > 30 ? 'var(--g-red)' : d > 14 ? 'var(--g-yellow)' : 'var(--muted)';
  }

  // ── Dialogs ──────────────────────────────────────────────────────────────

  openDialog(application?: Application): void {
    const data: ApplicationDialogData = {
      application: application ?? null,
      companies:   this.companySvc.companies(),
    };
    this.dialog.open(ApplicationDialogComponent, { width: '600px', data })
      .afterClosed()
      .subscribe(async (result: Application | undefined) => {
        if (result) {
          try {
            await this.appSvc.upsert(result);
            await showSuccess('Application saved', 'Record updated successfully.');
          } catch (error) {
            await showError('Failed to save', error);
          }
        }
      });
  }

  openStatusDialog(application: Application): void {
    const data: StatusUpdateDialogData = { application };
    this.dialog.open(StatusUpdateDialogComponent, { width: '380px', data })
      .afterClosed()
      .subscribe(async (res: { status: AppStatus; note: string } | undefined) => {
        if (res) {
          try {
            await this.appSvc.updateStatus(application.id, res.status, res.note);
            await showSuccess('Status updated', `Application is now "${res.status}"`);
          } catch (error) {
            await showError('Update failed', error);
          }
        }
      });
  }

  async onDelete(a: Application): Promise<void> {
    const confirmed = await confirmDelete('Delete this application?', 'This action cannot be undone.');
    if (!confirmed) return;

    try {
      await this.appSvc.delete(a.id);
      await showSuccess('Application deleted', 'The record was removed successfully.');
    } catch (error) {
      await showError('Failed to delete', error);
    }
  }
}