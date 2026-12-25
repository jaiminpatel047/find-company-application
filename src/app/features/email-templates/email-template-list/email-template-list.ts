import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule } from '@angular/material/paginator';
import { EmailTemplateService } from '../../../core/services/email-template.service';
import { EmailTemplate } from '../../../core/models/email-template.model';
import {
  EmailTemplateDialog,
  EmailTemplateDialogData,
} from '../email-template-dialog/email-template-dialog';
import { paginate } from '../../../shared/utils/paginate.util';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';

@Component({
  selector: 'app-email-template-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './email-template-list.html',
})
export class EmailTemplateList {
  private readonly dialog = inject(MatDialog);
  private readonly tplSvc = inject(EmailTemplateService);

  protected readonly displayedColumns = ['name', 'subject', 'actions'];

  protected readonly search = signal('');

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.tplSvc
      .templates()
      .filter(
        (t) => t.name.toLowerCase().includes(query) || t.subject.toLowerCase().includes(query),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly page = paginate(this.filtered, this.search);

  protected openDialog(template?: EmailTemplate): void {
    const isEdit = !!template;
    const data: EmailTemplateDialogData = { template: template ?? null };

    this.dialog
      .open(EmailTemplateDialog, {
        width: '900px',
        maxWidth: '96vw',
        panelClass: 'apply-dialog-panel',
        data,
      })
      .afterClosed()
      .subscribe(async (result: EmailTemplate | undefined) => {
        if (!result) return;

        try {
          await this.tplSvc.upsert(result);
          await showSuccess(
            isEdit ? 'Template updated' : 'Template added',
            isEdit
              ? 'Email template updated successfully.'
              : 'Email template created successfully.',
          );
        } catch (error) {
          await showError(isEdit ? 'Template not updated' : 'Template not added', error);
        }
      });
  }

  protected async deleteTemplate(t: EmailTemplate): Promise<void> {
    const confirmed = await confirmDelete(
      `Delete "${t.name}"?`,
      'This email template will be removed.',
    );
    if (!confirmed || !t.id) return;

    try {
      await this.tplSvc.delete(t.id);
      await showSuccess('Template deleted', 'Email template deleted successfully.');
    } catch (error) {
      await showError('Template not deleted', error);
    }
  }
}
