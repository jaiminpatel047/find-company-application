import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AppStatus } from '../../../core/models/application.model';
import { STATUS_COLORS } from '../../utils/status.util';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [style.background]="color()">{{ status() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<AppStatus>();
  protected readonly color = computed(() => STATUS_COLORS[this.status()]);
}
