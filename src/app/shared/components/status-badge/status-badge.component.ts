import { Component, input } from '@angular/core';  // input() — Angular 17.1+
import { AppStatus }        from '../../../core/models/application.model';

const CSS: Record<AppStatus, string> = {
  Applied:   'b-blue',
  Interview: 'b-green',
  Offered:   'b-yellow',
  Rejected:  'b-red',
  Hired:     'b-green',
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge" [class]="css()">{{ status() }}</span>`,
})
export class StatusBadgeComponent {
  // Angular 21: use signal-based input()
  readonly status = input.required<AppStatus>();
  readonly css    = () => CSS[this.status()] ?? 'b-gray';
}