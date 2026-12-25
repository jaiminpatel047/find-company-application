import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApplicationService } from '../../../core/services/application.service';
import { CompanyService } from '../../../core/services/company.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { APP_STATUSES, AppStatus, Application } from '../../../core/models/application.model';
import { ApplicationDialog, ApplicationDialogData } from '../application-dialog/application-dialog';
import { dayColor, daysAgo, parseDate } from '../../../shared/utils/date.util';
import { STATUS_COLORS } from '../../../shared/utils/status.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

type SortOption = 'recent' | 'oldest';

const BOARD_STATUSES: AppStatus[] = ['Applied', 'Interview', 'Offered', 'Hired', 'Rejected'];
const CARDS_STEP = 20;

@Component({
  selector: 'app-application-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
  ],
  templateUrl: './application-list.html',
  styleUrl: './application-list.scss',
})
export class ApplicationList {
  private readonly dialog = inject(MatDialog);
  private readonly appSvc = inject(ApplicationService);
  private readonly companySvc = inject(CompanyService);

  protected readonly isAdmin = inject(SupabaseService).isAdmin;
  protected readonly daysAgo = daysAgo;
  protected readonly dayColor = dayColor;
  protected readonly statuses = APP_STATUSES;

  protected readonly search = signal('');
  protected readonly sort = signal<SortOption>('recent');

  protected readonly savingId = signal('');
  private readonly limits = signal<Partial<Record<AppStatus, number>>>({});

  private readonly companyNames = computed(
    () => new Map(this.companySvc.companies().map((c) => [c.id, c.name])),
  );

  private readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const direction = this.sort() === 'recent' ? -1 : 1;
    return this.appSvc
      .apps()
      .filter(
        (a) =>
          this.companyName(a.cid).toLowerCase().includes(query) ||
          a.pos.toLowerCase().includes(query),
      )
      .sort((a, b) => direction * (parseDate(a.date).getTime() - parseDate(b.date).getTime()));
  });

  protected readonly columns = computed(() =>
    BOARD_STATUSES.map((status) => {
      const items = this.filtered().filter((a) => a.status === status);
      return {
        status,
        color: STATUS_COLORS[status],
        total: items.length,
        cards: items.slice(0, this.limits()[status] ?? CARDS_STEP),
      };
    }),
  );

  protected companyName(cid: string): string {
    return this.companyNames().get(cid) ?? 'Unknown';
  }

  protected openDialog(application?: Application): void {
    const data: ApplicationDialogData = {
      application: application ?? null,
      companies: this.companySvc.companies(),
    };
    this.dialog
      .open(ApplicationDialog, { width: '600px', data })
      .afterClosed()
      .subscribe(async (result: Application | undefined) => {
        if (!result) return;
        try {
          await this.appSvc.upsert(result);
          await showSuccess('Application saved', 'Record updated successfully.');
        } catch (error) {
          await showError('Failed to save', error);
        }
      });
  }

  protected showMore(status: AppStatus): void {
    this.limits.update((limits) => ({
      ...limits,
      [status]: (limits[status] ?? CARDS_STEP) + CARDS_STEP,
    }));
  }

  protected async changeStatus(application: Application, select: HTMLSelectElement): Promise<void> {
    this.savingId.set(application.id);
    try {
      await this.appSvc.updateStatus(application.id, select.value as AppStatus);
    } catch (error) {
      select.value = application.status;
      await showError('Update failed', error);
    } finally {
      this.savingId.set('');
    }
  }

  protected async deleteApplication(application: Application): Promise<void> {
    const confirmed = await confirmDelete(
      'Delete this application?',
      'This action cannot be undone.',
    );
    if (!confirmed) return;

    try {
      await this.appSvc.delete(application.id);
      await showSuccess('Application deleted', 'The record was removed successfully.');
    } catch (error) {
      await showError('Failed to delete', error);
    }
  }
}
