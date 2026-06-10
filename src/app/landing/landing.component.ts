import { Component, OnInit, inject, HostListener } from '@angular/core';
import { Router }                    from '@angular/router';
import { CompanyGridComponent }      from './components/company-grid/company-grid.component';
import { CompanyService }            from '../core/services/company.service';
import { TechnologyService }         from '../core/services/technology.service';
import { LocationService }           from '../core/services/location.service';
import { NavbarComponent }           from './components/navbar/navbar.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CompanyGridComponent, NavbarComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent implements OnInit {

  private readonly companySvc = inject(CompanyService);
  private readonly techSvc    = inject(TechnologyService);
  private readonly locSvc     = inject(LocationService);
  private readonly router     = inject(Router);

  ngOnInit(): void {
    Promise.all([
      this.companySvc.load(),
      this.techSvc.load(),
      this.locSvc.load(),
    ]);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      this.router.navigate(['/login']);
    }
  }
}
