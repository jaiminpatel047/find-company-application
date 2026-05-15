import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { EmailTemplateService } from '../../../core/services/email-template.service';
import { EmailTemplate } from '../../../core/models/email-template.model';
import { EmailTemplateDialogComponent, EmailTemplateDialogData } from '../email-template-dialog/email-template-dialog.component';
import { confirmDelete, showError, showSuccess } from '../../../shared/utils/alert.util';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-email-template-list',
  standalone: true,
  imports: [FormsModule,MatTableModule, MatButtonModule, MatIconModule,MatFormFieldModule, MatInputModule,MatDialogModule, MatTooltipModule, MatPaginatorModule,],
  templateUrl: './email-template-list.component.html',
})
export class EmailTemplateListComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  readonly tplSvc         = inject(EmailTemplateService);

  readonly displayedColumns = ['name', 'subject', 'actions'];

  search    = '';
  private searchSubject = new Subject<string>();

  pageIndex = 0;
  pageSize  = 9;

  ngOnInit(): void {
    this.searchSubject.pipe(debounceTime(350),distinctUntilChanged()).subscribe(val => {
      this.search = val;
      this.pageIndex = 0;
    });
  }

  onSearch(val: string): void {
    this.searchSubject.next(val);
  }

  get filtered(): EmailTemplate[] {
    const q = this.search.toLowerCase();
    return this.tplSvc.templates()
      .filter(t => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  }

  get pageSlice(): EmailTemplate[] {
    const s = this.pageIndex * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }

  onPage(e: PageEvent): void { this.pageIndex = e.pageIndex; this.pageSize = e.pageSize; }

  openDialog(template?: EmailTemplate): void {
    const isEdit = !!template;
    const data: EmailTemplateDialogData = { template: template ?? null };
    
    this.dialog.open(EmailTemplateDialogComponent, { width: '900px', maxWidth: '96vw',panelClass: 'apply-dialog-panel',data })
      .afterClosed()
      .subscribe(async (result: EmailTemplate | undefined) => {
        if (!result) return;

        try {
          await this.tplSvc.upsert(result);
          await showSuccess(
            isEdit ? 'Template updated' : 'Template added',
            isEdit ? 'Email template updated successfully.' : 'Email template created successfully.'
          );
        } catch (error) {
          await showError(
            isEdit ? 'Template not updated' : 'Template not added',
            error
          );
        }
      });
  }

  async onDelete(t: EmailTemplate): Promise<void> {
    const confirmed = await confirmDelete(`Delete "${t.name}"?`, 'This email template will be removed.');
    if (!confirmed) return;

    try {
      if(t.id != null) {
           await this.tplSvc.delete(t.id);
           await showSuccess('Template deleted', 'Email template deleted successfully.');           
      }
    } catch (error) {
      await showError('Template not deleted', error);
    }
  }
}
