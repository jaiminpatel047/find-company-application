import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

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

  toggleSave() {
    this.saved = !this.saved;
  }

  favicon(website: string): string {
    const domain = website.replace(/https?:\/\//, '').replace(/\/.*/, '');
    return `https://www.google.com/s2/favicons?sz=48&domain=${domain}`;
  }

  openWebsite() {
    if (this.companyDetail?.website) {
      window.open(this.companyDetail.website, '_blank');
    }
  }
}