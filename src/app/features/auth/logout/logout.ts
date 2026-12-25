import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { SupabaseService } from '../../../core/services/supabase.service';
import { ApplicationService } from '../../../core/services/application.service';
import { HrService } from '../../../core/services/hr.service';
import { UserService } from '../../../core/services/user.service';
import { EmailTemplateService } from '../../../core/services/email-template.service';

@Component({
  selector: 'app-logout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatCardModule],
  template: `
    <div class="auth-body">
      <div class="auth-wrap">
        <mat-card class="auth-card logout-card">
          <mat-icon class="logout-card-icon">logout</mat-icon>
          <h2 class="logout-title">You've been signed out</h2>
          <p class="logout-text">
            Redirecting to login in <strong>{{ countdown() }}</strong
            >s
          </p>
          <a class="logout-button" mat-flat-button routerLink="/login">
            <mat-icon>login</mat-icon> Sign back in
          </a>
        </mat-card>
      </div>
    </div>
  `,
})
export class Logout implements OnInit {
  private readonly sb = inject(SupabaseService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userData = [
    inject(ApplicationService),
    inject(HrService),
    inject(UserService),
    inject(EmailTemplateService),
  ];

  protected readonly countdown = signal(5);

  async ngOnInit(): Promise<void> {
    this.userData.forEach((service) => service.clear());
    await this.sb.signOut();
    if (this.destroyRef.destroyed) return;

    const timer = setInterval(() => {
      this.countdown.update((seconds) => seconds - 1);
      if (this.countdown() > 0) return;
      clearInterval(timer);
      this.router.navigate(['/login']);
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }
}
