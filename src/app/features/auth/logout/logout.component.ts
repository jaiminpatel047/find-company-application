import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink }           from '@angular/router';
import { MatButtonModule }              from '@angular/material/button';
import { MatIconModule }                from '@angular/material/icon';
import { MatCardModule }                from '@angular/material/card';
import { SupabaseService }              from '../../../core/services/supabase.service';

@Component({
  selector: 'app-logout',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatCardModule],
  template: `
    <div class="auth-body">
      <div class="auth-wrap">
        <mat-card style="width:100%;max-width:400px;border-radius:24px;
                         padding:40px;text-align:center;">
          <mat-icon style="font-size:56px;height:56px;width:56px;
                           margin-bottom:16px;">logout</mat-icon>
          <h2 style="margin-bottom:8px;">You've been signed out</h2>
          <p style="color:var(--muted);margin-bottom:24px;">
            Redirecting to login in <strong>{{ countdown }}</strong>s
          </p>
          <a mat-flat-button routerLink="/login"
             style="width:100%;border-radius:14px;">
            <mat-icon>login</mat-icon> Sign back in
          </a>
        </mat-card>
      </div>
    </div>
  `,
})
export class LogoutComponent implements OnInit, OnDestroy {
  countdown = 5;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private sb: SupabaseService, private router: Router) {}

  async ngOnInit(): Promise<void> {
    await this.sb.client.auth.signOut();
    this.timer = setInterval(() => {
      if (--this.countdown <= 0) this.router.navigate(['/login']);
    }, 1000);
  }

  ngOnDestroy(): void { if (this.timer) clearInterval(this.timer); }
}