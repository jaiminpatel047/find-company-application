import { TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { CompanyService } from '../../../core/services/company.service';
import { TechnologyService } from '../../../core/services/technology.service';
import { LocationService } from '../../../core/services/location.service';
import { Company } from '../../../core/models/company.model';
import { CompanyCard } from '../../../shared/components/company-card/company-card';
import {
  CompanyDetailDialog,
  CompanyDetailDialogData,
} from '../../../features/companies/company-detail-dialog/company-detail-dialog';
import { matchesLocation, usesTechnology } from '../../../shared/utils/company.util';
import { TILE_COLORS } from '../../../shared/utils/color.util';
import { paginate } from '../../../shared/utils/paginate.util';

const PAGE_SIZE = 20;
const MAX_PAGE_BUTTONS = 5;
const CITY_TILES = 2;
const FIRST_TECHS = 9;

@Component({
  selector: 'app-company-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TitleCasePipe, MatIconModule, CompanyCard],
  templateUrl: './company-grid.html',
  styleUrl: './company-grid.scss',
})
export class CompanyGrid implements OnInit {
  private readonly companySvc = inject(CompanyService);
  private readonly dialog = inject(MatDialog);
  protected readonly techSvc = inject(TechnologyService);
  protected readonly locSvc = inject(LocationService);

  protected readonly searchText = signal('');
  protected readonly activeTech = signal('');
  protected readonly activeCity = signal('');
  protected readonly loading = signal(true);
  protected readonly loadFailed = this.companySvc.loadFailed;
  protected readonly skeletons = Array.from({ length: 8 }, (_, index) => index);

  protected readonly heroWords = ['.NET', 'Angular', 'React', 'JavaScript', '.NET'];
  protected readonly showAllTechs = signal(false);

  protected readonly hasActive = computed(
    () => !!(this.searchText() || this.activeTech() || this.activeCity()),
  );

  protected readonly filtered = computed(() => {
    const query = this.searchText().toLowerCase().trim();
    const techId = this.activeTech();
    const tech = techId ? this.techSvc.getById(techId) : undefined;

    return this.companySvc.companies().filter((c) => {
      const text = [c.name, c.location, c.industry, ...this.techSvc.namesOf(c.tech_ids)]
        .join('\n')
        .toLowerCase();
      return (
        text.includes(query) &&
        (!techId || usesTechnology(c, tech)) &&
        matchesLocation(c.location, this.activeCity())
      );
    });
  });

  /** The cities with the most companies get a tile, the rest are in the list. */
  protected readonly cityTiles = computed(() =>
    this.locSvc
      .cities()
      .map((name) => ({
        name,
        count: this.companySvc.companies().filter((c) => matchesLocation(c.location, name)).length,
      }))
      .filter((city) => city.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, CITY_TILES),
  );

  protected readonly hasMoreTechs = computed(() => this.techSvc.techs().length > FIRST_TECHS);
  protected readonly visibleTechs = computed(() =>
    this.techSvc
      .techs()
      .filter(
        (t, index) => this.showAllTechs() || index < FIRST_TECHS || t.id === this.activeTech(),
      ),
  );

  protected readonly page = paginate(
    this.filtered,
    () => [this.searchText(), this.activeTech(), this.activeCity()],
    PAGE_SIZE,
  );

  protected readonly cards = computed(() =>
    this.page.slice().map((company, index) => ({
      company,
      technology: this.techSvc.namesOf(company.tech_ids)[0] ?? '',
      color: TILE_COLORS[index % TILE_COLORS.length],
    })),
  );

  protected readonly pageNumbers = computed(() => {
    const total = this.page.totalPages();
    const count = Math.min(total, MAX_PAGE_BUTTONS);
    const first = Math.min(Math.max(1, this.page.pageIndex() - 1), total - count + 1);
    return Array.from({ length: count }, (_, index) => first + index);
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    await Promise.all([this.companySvc.load(), this.techSvc.load(), this.locSvc.load()]);
    this.loading.set(false);
  }

  protected toggleTech(id: string): void {
    this.activeTech.update((active) => (active === id ? '' : id));
  }

  protected toggleCity(name: string): void {
    this.activeCity.update((active) => (active === name ? '' : name));
  }

  protected reset(): void {
    this.searchText.set('');
    this.activeTech.set('');
    this.activeCity.set('');
  }

  protected openDetail(company: Company, color: string): void {
    const data: CompanyDetailDialogData = { company, color, techs: this.techSvc.techs() };
    this.dialog.open(CompanyDetailDialog, {
      width: '680px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'tile-dialog',
      data,
    });
  }
}
