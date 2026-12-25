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
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule } from '@angular/material/paginator';
import { CompanyService } from '../../../core/services/company.service';
import { HrService } from '../../../core/services/hr.service';
import { TechnologyService } from '../../../core/services/technology.service';
import { LocationService } from '../../../core/services/location.service';
import { ExternalUrlPipe } from '../../../shared/pipes/external-url.pipe';
import { InitialsPipe } from '../../../shared/pipes/initials.pipe';
import { colorFromName } from '../../../shared/utils/color.util';
import { matchesLocation, usesTechnology } from '../../../shared/utils/company.util';
import { paginate } from '../../../shared/utils/paginate.util';

@Component({
  selector: 'app-hr-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ExternalUrlPipe,
    InitialsPipe,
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
  templateUrl: './hr-list.html',
  styleUrl: './hr-list.css',
})
export class HrList {
  private readonly hrSvc = inject(HrService);
  private readonly companySvc = inject(CompanyService);
  protected readonly techSvc = inject(TechnologyService);
  protected readonly locSvc = inject(LocationService);

  protected readonly colorFromName = colorFromName;
  protected readonly displayedColumns = [
    'name',
    'company',
    'technology',
    'email',
    'phone',
    'actions',
  ];

  protected readonly search = signal('');
  protected readonly industryFilter = signal('');
  protected readonly cityFilter = signal('');
  protected readonly areaFilter = linkedSignal({ source: this.cityFilter, computation: () => '' });
  protected readonly view = signal<'grid' | 'list'>('list');

  protected readonly areas = computed(() => this.locSvc.areasForCity(this.cityFilter()));

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const techId = this.industryFilter();
    const tech = techId ? this.techSvc.getById(techId) : undefined;
    return this.hrSvc.hrs().filter((hr) => {
      const text = [hr.name, hr.email, hr.phone, hr.role, hr.company?.name, hr.company?.industry]
        .join(' ')
        .toLowerCase();
      return (
        text.includes(query) &&
        (!techId || usesTechnology(this.companySvc.getById(hr.company_id) ?? hr.company, tech)) &&
        matchesLocation(hr.company?.location, this.cityFilter(), this.areaFilter())
      );
    });
  });

  protected readonly page = paginate(this.filtered, () => [
    this.search(),
    this.industryFilter(),
    this.cityFilter(),
    this.areaFilter(),
  ]);

  protected toggleView(): void {
    this.view.update((view) => (view === 'grid' ? 'list' : 'grid'));
  }
}
