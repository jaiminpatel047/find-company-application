import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Company } from '../../../core/models/company.model';
import { Technology } from '../../../core/models/technology.model';
import { ExternalUrlPipe } from '../../../shared/pipes/external-url.pipe';

export interface CompanyDetailDialogData {
  company: Company;
  color: string;
  techs: Technology[];
}

@Component({
  selector: 'app-company-detail-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatIconModule, ExternalUrlPipe],
  templateUrl: './company-detail-dialog.html',
  styleUrl: './company-detail-dialog.scss',
})
export class CompanyDetailDialog {
  private readonly data = inject<CompanyDetailDialogData>(MAT_DIALOG_DATA);

  protected readonly company = this.data.company;
  protected readonly color = this.data.color;
  protected readonly techNames = (this.company.tech_ids ?? []).map(
    (id) => this.data.techs.find((t) => t.id === id)?.name ?? 'Unknown',
  );
}
