import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <rect width="14" height="14" rx="5" fill="var(--mint)" />
      <rect x="16" width="14" height="14" rx="7" fill="var(--butter)" />
      <rect y="16" width="14" height="14" rx="7" fill="var(--lilac)" />
      <rect x="16" y="16" width="14" height="14" rx="5" fill="#ff9db8" />
    </svg>
    findCampny
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.03em;
    }
  `,
})
export class Logo {}
