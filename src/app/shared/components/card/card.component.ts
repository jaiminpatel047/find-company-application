import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { colorFromName, initialsFromName } from '../../utils/color.util';

@Component({
  selector: 'card-grid',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss']
})
export class CardGridComponent {

  @Input() companyDetail: any;

  saved = false;

  readonly color = colorFromName;
  readonly initials = initialsFromName;

  toggleSave() {
    this.saved = !this.saved;
  }

  favicon(website: string): string {
    if (!website) return '';
    const domain = website.replace(/https?:\/\//, '').replace(/\/.*/, '');
    return `https://www.google.com/s2/favicons?sz=48&domain=${domain}`;
  }

  openWebsite() {
    if (this.companyDetail?.website) {
      const url = this.companyDetail.website;
      const full = url.startsWith('http') ? url : `https://${url}`;
      window.open(full, '_blank');
    }
  }
}