import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule } from '@angular/material/paginator';
import { CompanyService } from '../../../core/services/company.service';
import { ApplicationService } from '../../../core/services/application.service';
import { TechnologyService } from '../../../core/services/technology.service';
import { LocationService } from '../../../core/services/location.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { HrService } from '../../../core/services/hr.service';
import { Company } from '../../../core/models/company.model';
import { CompanyDialog, CompanyDialogData } from '../company-dialog/company-dialog';
import { ApplyDialog, ApplyDialogData, ApplyDialogResult } from '../apply-dialog/apply-dialog';
import { InitialsPipe } from '../../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago.pipe';
import { colorFromName } from '../../../shared/utils/color.util';
import { matchesLocation, usesTechnology } from '../../../shared/utils/company.util';
import { todayIso } from '../../../shared/utils/date.util';
import { paginate } from '../../../shared/utils/paginate.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-company-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    InitialsPipe,
    TimeAgoPipe,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatTooltipModule,
    MatChipsModule,
    MatPaginatorModule,
  ],
  templateUrl: './company-list.html',
  styleUrl: './company-list.css',
})
export class CompanyList {
  private readonly dialog = inject(MatDialog);
  private readonly companySvc = inject(CompanyService);
  private readonly appSvc = inject(ApplicationService);
  private readonly hrSvc = inject(HrService);
  protected readonly techSvc = inject(TechnologyService);
  protected readonly locSvc = inject(LocationService);

  protected readonly isAdmin = inject(SupabaseService).isAdmin;
  protected readonly colorFromName = colorFromName;

  protected readonly search = signal('');
  protected readonly industryFilter = signal('');
  protected readonly cityFilter = signal('');
  protected readonly areaFilter = linkedSignal({ source: this.cityFilter, computation: () => '' });
  protected readonly view = signal<'grid' | 'list'>('list');

  protected readonly areas = computed(() => this.locSvc.areasForCity(this.cityFilter()));
  protected readonly displayedColumns = computed(() => {
    const columns = ['name', 'industry', 'location', 'hr', 'status'];
    return this.isAdmin() ? [...columns, 'actions'] : columns;
  });

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const techId = this.industryFilter();
    const tech = techId ? this.techSvc.getById(techId) : undefined;
    return this.companySvc
      .companies()
      .filter(
        (c) =>
          (c.name.toLowerCase().includes(query) ||
            (c.location ?? '').toLowerCase().includes(query)) &&
          (!techId || usesTechnology(c, tech)) &&
          matchesLocation(c.location, this.cityFilter(), this.areaFilter()),
      );
  });

  protected readonly page = paginate(this.filtered, () => [
    this.search(),
    this.industryFilter(),
    this.cityFilter(),
    this.areaFilter(),
  ]);

  /** The visible page, with the values the template would otherwise rebuild on every check. */
  protected readonly rows = computed(() =>
    this.page.slice().map((company) => ({
      ...company,
      techNames: this.techSvc.namesOf(company.tech_ids),
      hrNames:
        company.hrs
          .map((hr) => hr.name)
          .filter(Boolean)
          .join(', ') || '-',
      hasHrEmail: company.hrs.some((hr) => !!hr.email?.trim()),
    })),
  );

  protected toggleView(): void {
    this.view.update((view) => (view === 'grid' ? 'list' : 'grid'));
  }

  protected openDialog(company?: Company): void {
    const isEdit = !!company;
    const data: CompanyDialogData = {
      company: company ?? null,
      techs: this.techSvc.techs(),
      locations: this.locSvc.locations(),
    };
    this.dialog
      .open(CompanyDialog, { width: '640px', data })
      .afterClosed()
      .subscribe(async (result: Company | undefined) => {
        if (!result) return;

        if (this.companySvc.isDuplicate(result.name, result.id)) {
          await showError('Company not saved', `"${result.name}" already exists.`);
          return;
        }

        try {
          // The company row must exist before its HR rows, and is reloaded to pick them up
          await this.companySvc.upsert(result);
          await this.hrSvc.replaceForCompany(result.id, result.hrs);
          await this.companySvc.load();
          await showSuccess(
            isEdit ? 'Company updated' : 'Company added',
            isEdit ? 'Company data updated successfully.' : 'Company data inserted successfully.',
          );
        } catch (error) {
          await showError(isEdit ? 'Company not updated' : 'Company not added', error);
        }
      });
  }

  protected async deleteCompany(company: Company): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${company.name}"?`,
      'This will delete the company and all its applications.',
    );
    if (!confirmed) return;

    try {
      await this.hrSvc.deleteByCompany(company.id);
      await this.appSvc.deleteByCompany(company.id);
      await this.companySvc.delete(company.id);
      await showSuccess('Company deleted', 'Company data deleted successfully.');
    } catch (error) {
      await showError('Company not deleted', error);
    }
  }

  protected openApplyDialog(company: Company): void {
    const data: ApplyDialogData = { company };
    this.dialog
      .open(ApplyDialog, {
        width: '900px',
        maxWidth: '96vw',
        panelClass: 'apply-dialog-panel',
        data,
      })
      .afterClosed()
      .subscribe(async (result: ApplyDialogResult | undefined) => {
        if (!result) return;
        try {
          await this.saveApplication(company, result);
          await showSuccess('Applied!', `Successfully marked "${company.name}" as applied.`);
        } catch (error) {
          await showError('Failed to apply', error);
        }
      });
  }

  private async saveApplication(company: Company, contact: ApplyDialogResult): Promise<void> {
    const now = new Date().toISOString();
    if (!this.appSvc.apps().some((a) => a.cid === company.id)) {
      await this.appSvc.upsert({
        id: Date.now().toString(),
        created_at: now,
        cid: company.id,
        pos: 'Job Application',
        date: todayIso(),
        status: 'Applied',
        hr: contact.hrName,
        url: company.website || '',
        notes: `Applied via email to ${contact.hrEmail}.`,
      });
    }
    await this.companySvc.markApplied(company.id, now);
  }
}
