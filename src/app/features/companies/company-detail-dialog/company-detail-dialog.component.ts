import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Company } from '../../../core/models/company.model';
import { Technology } from '../../../core/models/technology.model';
import { colorFromName, initialsFromName } from '../../../shared/utils/color.util';

export interface CompanyDetailDialogData {
  company: Company;
  techs: Technology[];
}

@Component({
  selector: 'app-company-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './company-detail-dialog.component.html',
  styleUrls: ['./company-detail-dialog.component.scss']
})
export class CompanyDetailDialogComponent {
  readonly color = colorFromName;
  readonly initials = initialsFromName;

  constructor(
    public ref: MatDialogRef<CompanyDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: CompanyDetailDialogData,
  ) {}

  techName(id: string): string {
    return this.data.techs.find(t => t.id === id)?.name || 'Unknown';
  }

  openWebsite() {
    if (this.data.company.website) {
      const url = this.data.company.website;
      const full = url.startsWith('http') ? url : `https://${url}`;
      window.open(full, '_blank');
    }
  }

  openLinkedIn() {
    if (this.data.company.linkedin_url) {
      const url = this.data.company.linkedin_url;
      const full = url.startsWith('http') ? url : `https://${url}`;
      window.open(full, '_blank');
    }
  }
}
