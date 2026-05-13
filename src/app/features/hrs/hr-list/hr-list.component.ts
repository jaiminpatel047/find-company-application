import { Component, inject, OnInit }             from '@angular/core';
import { FormsModule }                   from '@angular/forms';
import { MatTableModule }                from '@angular/material/table';
import { MatButtonModule }               from '@angular/material/button';
import { MatIconModule }                 from '@angular/material/icon';
import { MatSelectModule }               from '@angular/material/select';
import { MatFormFieldModule }            from '@angular/material/form-field';
import { MatInputModule }                from '@angular/material/input';
import { MatCardModule }                 from '@angular/material/card';
import { MatTooltipModule }              from '@angular/material/tooltip';
import { MatChipsModule }                from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { HrService }                     from '../../../core/services/hr.service';
import { TechnologyService }             from '../../../core/services/technology.service';
import { LocationService }               from '../../../core/services/location.service';
import { Hr }                            from '../../../core/models/hr.model';
import { InitialsPipe }                  from '../../../shared/pipes/initials.pipe';
import { colorFromName }                 from '../../../shared/utils/color.util';
import { Subject }                       from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-hr-list',
  standalone: true,
  imports: [
    FormsModule, InitialsPipe,
    MatTableModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatInputModule,
    MatCardModule, MatTooltipModule, MatChipsModule, MatPaginatorModule,
  ],
  templateUrl: './hr-list.component.html',
  styleUrl: './hr-list.component.css',
})
export class HrListComponent implements OnInit {
  readonly hrSvc   = inject(HrService);
  readonly techSvc = inject(TechnologyService);
  readonly locSvc  = inject(LocationService);

  readonly colorFromName = colorFromName;

  search         = '';
  private searchSubject = new Subject<string>();

  industryFilter = '';
  cityFilter     = '';
  areaFilter     = '';
  view: 'grid' | 'list' = 'list';
  pageIndex      = 0;
  pageSize       = 9;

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

  readonly displayedColumns = ['name', 'company', 'technology', 'email', 'phone', 'actions'];

  get filtered(): Hr[] {
    const q = this.search.toLowerCase();
    return this.hrSvc.hrs().filter(hr => {
      const companyName = (hr.company?.name ?? '').toLowerCase();
      const industry = hr.company?.industry ?? '';
      const loc = (hr.company?.location ?? '').toLowerCase();
      const haystack = [
        hr.name,
        hr.email,
        hr.phone,
        hr.role,
        companyName,
        industry,
      ].join(' ').toLowerCase();

      return haystack.includes(q)
        && (!this.industryFilter || industry === this.industryFilter)
        && (!this.cityFilter     || loc.includes(this.cityFilter.toLowerCase()))
        && (!this.areaFilter     || loc.includes(this.areaFilter.toLowerCase()));
    });
  }

  get pageSlice(): Hr[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  onCityChange(city: string): void { this.cityFilter = city; this.areaFilter = ''; this.pageIndex = 0; }

  areasForCity(): string[] { return this.locSvc.areasForCity(this.cityFilter); }

  toggleView(): void { this.view = this.view === 'grid' ? 'list' : 'grid'; }
}
