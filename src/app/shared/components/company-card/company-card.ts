import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { InitialsPipe } from '../../pipes/initials.pipe';

@Component({
  selector: 'app-company-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InitialsPipe],
  templateUrl: './company-card.html',
  styleUrl: './company-card.scss',
})
export class CompanyCard {
  readonly name = input.required<string>();
  readonly location = input<string>('');
  readonly technology = input<string>('');
  readonly color = input.required<string>();

  readonly opened = output<void>();
}
