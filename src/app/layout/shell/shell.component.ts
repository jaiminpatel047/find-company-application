import { Component, OnInit }         from '@angular/core';
import { RouterOutlet, RouterLink,
         RouterLinkActive }          from '@angular/router';
import { FormsModule }               from '@angular/forms';
import { MatToolbarModule }          from '@angular/material/toolbar';
import { MatSidenavModule }          from '@angular/material/sidenav';
import { MatListModule }             from '@angular/material/list';
import { MatIconModule }             from '@angular/material/icon';
import { MatButtonModule }           from '@angular/material/button';
import { MatInputModule }            from '@angular/material/input';
import { MatFormFieldModule }        from '@angular/material/form-field';
import { MatTooltipModule }          from '@angular/material/tooltip';
import { CompanyService }            from '../../core/services/company.service';
import { ApplicationService }        from '../../core/services/application.service';
import { TechnologyService }         from '../../core/services/technology.service';
import { LocationService }           from '../../core/services/location.service';
import { HrService }                 from '../../core/services/hr.service';
import { SupabaseService }           from '../../core/services/supabase.service';
import { Router }                    from '@angular/router';

interface NavItem { path: string; icon: string; label: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule,
    MatToolbarModule, MatSidenavModule, MatListModule,MatIconModule, MatButtonModule, MatInputModule, MatFormFieldModule, 
    MatTooltipModule,],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})

export class ShellComponent implements OnInit {
  search = ''; userEmail = 'JT'; userRole = 'user';

  readonly allNavItems: NavItem[] = [
    { path: '/dashboard/companies',       icon: 'business',           label: 'Companies'       },
    { path: '/dashboard/hrs',             icon: 'badge',              label: 'HR'              },
    { path: '/dashboard/applications',    icon: 'send',               label: 'Applications'    },
    { path: '/dashboard/technologies',    icon: 'code',               label: 'Technologies'    },
    { path: '/dashboard/locations',       icon: 'location_on',        label: 'Locations'       },
    { path: '/dashboard/email-templates', icon: 'mail',               label: 'Email Templates' },
    { path: '/dashboard/users',           icon: 'group',              label: 'Users'           },
    { path: '/dashboard/overview',        icon: 'bar_chart',          label: 'Dashboard'       },
  ];

  navItems: NavItem[] = [];

  constructor(
    private companySvc: CompanyService,
    private appSvc:     ApplicationService,
    private techSvc:    TechnologyService,
    private locSvc:     LocationService,
    private hrSvc:      HrService,
    private sb:         SupabaseService,
    private router:     Router,
  ) {}

  async ngOnInit(): Promise<void> {
    // Load user
    const { data } = await this.sb.client.auth.getUser();
    this.userEmail = data.user?.email ?? 'Unknown User';

    if (data.user?.id) {
      const { data: profile } = await this.sb.client.from('users').select('role').eq('id', data.user.id).single();
      this.userRole = profile?.role ?? 'user';
    }

    if (this.userRole === 'admin') {
      this.navItems = [...this.allNavItems];
    } else {
      this.navItems = this.allNavItems.filter(i => 
        ['Companies', 'Applications', 'Dashboard'].includes(i.label)
      );
    }

    // Load all data in parallel for optimization
    try {
      await Promise.all([
        this.companySvc.load(),
        this.appSvc.load(),
        this.techSvc.load(),
        this.locSvc.load(),
        this.hrSvc.load(),
      ]);
    } catch (error) {
      console.error('ShellComponent.ngOnInit: Failed to load core data', error);
    }
  }

  get initials(): string {
    return this.userEmail.slice(0, 2).toUpperCase();
  }

  logout(): void { 
    this.router.navigate(['/logout']); 
  }
}
