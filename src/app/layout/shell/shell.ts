import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CompanyService } from '../../core/services/company.service';
import { ApplicationService } from '../../core/services/application.service';
import { TechnologyService } from '../../core/services/technology.service';
import { LocationService } from '../../core/services/location.service';
import { HrService } from '../../core/services/hr.service';
import { UserService } from '../../core/services/user.service';
import { EmailTemplateService } from '../../core/services/email-template.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { Logo } from '../../shared/components/logo/logo';

interface NavItem {
  path: string;
  icon: string;
  label: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard/companies', icon: 'business', label: 'Companies' },
  { path: '/dashboard/hrs', icon: 'badge', label: 'HR', adminOnly: true },
  { path: '/dashboard/applications', icon: 'send', label: 'Applications' },
  { path: '/dashboard/technologies', icon: 'code', label: 'Technologies', adminOnly: true },
  { path: '/dashboard/locations', icon: 'location_on', label: 'Locations', adminOnly: true },
  { path: '/dashboard/email-templates', icon: 'mail', label: 'Email Templates', adminOnly: true },
  { path: '/dashboard/users', icon: 'group', label: 'Users', adminOnly: true },
  { path: '/dashboard/overview', icon: 'bar_chart', label: 'Dashboard' },
  { path: '/dashboard/profile', icon: 'manage_accounts', label: 'My Profile' },
];

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, Logo],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell implements OnInit {
  private readonly companySvc = inject(CompanyService);
  private readonly appSvc = inject(ApplicationService);
  private readonly techSvc = inject(TechnologyService);
  private readonly locSvc = inject(LocationService);
  private readonly hrSvc = inject(HrService);
  private readonly userSvc = inject(UserService);
  private readonly tplSvc = inject(EmailTemplateService);
  private readonly sb = inject(SupabaseService);
  private readonly router = inject(Router);

  protected readonly userEmail = this.sb.userEmail;
  protected readonly menuOpen = signal(false);
  protected readonly navItems = computed(() =>
    NAV_ITEMS.filter((item) => !item.adminOnly || this.sb.isAdmin()),
  );

  async ngOnInit(): Promise<void> {
    try {
      await this.sb.ensureUserRole();
      const loads = [
        this.companySvc.load(),
        this.appSvc.load(),
        this.techSvc.load(),
        this.locSvc.load(),
        this.tplSvc.load(),
      ];
      if (this.sb.isAdmin()) loads.push(this.hrSvc.load(), this.userSvc.load());
      await Promise.all(loads);
    } catch (error) {
      console.error('Shell: failed to load core data', error);
    }
  }

  protected logout(): void {
    this.router.navigate(['/logout']);
  }
}
