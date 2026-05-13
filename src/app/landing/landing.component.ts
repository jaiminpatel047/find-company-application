import { Component, OnInit, inject } from '@angular/core';
import { CompanyGridComponent }      from './components/company-grid/company-grid.component';
import { CompanyService }            from '../core/services/company.service';
import { TechnologyService }         from '../core/services/technology.service';
import { LocationService }           from '../core/services/location.service';
import { NavbarComponent } from './components/navbar/navbar.component';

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

  ngOnInit(): void {
    Promise.all([
      this.companySvc.load(),
      this.techSvc.load(),
      this.locSvc.load(),
    ]);
  }
}
