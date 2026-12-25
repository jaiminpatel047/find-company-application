import { AppStatus } from '../../core/models/application.model';

/** Background per status, shared by the board columns and the status badges. */
export const STATUS_COLORS: Record<AppStatus, string> = {
  Applied: 'var(--sky)',
  Interview: 'var(--butter)',
  Offered: 'var(--lilac)',
  Hired: 'var(--mint)',
  Rejected: 'var(--pink)',
};
