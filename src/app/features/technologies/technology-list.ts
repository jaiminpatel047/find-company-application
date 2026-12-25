import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule } from '@angular/material/paginator';
import { TechnologyService } from '../../core/services/technology.service';
import { TECH_CATEGORIES, TechCategory, Technology } from '../../core/models/technology.model';
import { TechnologyDialog, TechDialogData } from './technology-dialog';
import { colorFromName } from '../../shared/utils/color.util';
import { paginate } from '../../shared/utils/paginate.util';
import { confirmDelete, showError, showSuccess } from '../../shared/utils/alert.util';

@Component({
  selector: 'app-technology-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './technology-list.html',
})
export class TechnologyList {
  private readonly dialog = inject(MatDialog);
  private readonly techSvc = inject(TechnologyService);

  protected readonly colorFromName = colorFromName;

  protected readonly categories = TECH_CATEGORIES;
  protected readonly displayedColumns = ['name', 'category', 'actions'];

  protected readonly search = signal('');
  protected readonly categoryFilter = signal<TechCategory | ''>('');

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const category = this.categoryFilter();
    return this.techSvc
      .techs()
      .filter((t) => t.name.toLowerCase().includes(query) && (!category || t.category === category))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly page = paginate(this.filtered, () => [this.search(), this.categoryFilter()]);

  protected openDialog(tech?: Technology): void {
    const isEdit = !!tech;
    const data: TechDialogData = { tech: tech ?? null };
    this.dialog
      .open(TechnologyDialog, { width: '480px', data })
      .afterClosed()
      .subscribe(async (result: Technology | undefined) => {
        if (!result) return;

        if (this.techSvc.isDuplicate(result.name, result.id)) {
          await showError('Technology not saved', `"${result.name}" already exists.`);
          return;
        }

        try {
          await this.techSvc.upsert(result);
          await showSuccess(
            isEdit ? 'Technology updated' : 'Technology added',
            isEdit
              ? 'Technology data updated successfully.'
              : 'Technology data inserted successfully.',
          );
        } catch (error) {
          await showError(isEdit ? 'Technology not updated' : 'Technology not added', error);
        }
      });
  }

  protected async deleteTechnology(t: Technology): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${t.name}"?`,
      'This technology will be removed.',
    );
    if (!confirmed) return;

    try {
      await this.techSvc.delete(t.id);
      await showSuccess('Technology deleted', 'Technology data deleted successfully.');
    } catch (error) {
      await showError('Technology not deleted', error);
    }
  }
}
