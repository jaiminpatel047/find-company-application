import { Component, OnInit, inject, HostListener } from '@angular/core';
import { Router }                    from '@angular/router';
import { Title, Meta }               from '@angular/platform-browser';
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
  private readonly titleSvc   = inject(Title);
  private readonly metaSvc    = inject(Meta);

  ngOnInit(): void {
    // Set page title and meta for SEO (updated dynamically so crawlers always get fresh data)
    this.titleSvc.setTitle('Find IT Companies in Ahmedabad | Jobs & HR Contacts for Developers');

    this.metaSvc.updateTag({
      name: 'description',
      content: 'Browse 100+ IT companies in Ahmedabad. Find HR contacts, tech stacks, and apply directly via email. The go-to directory for developers job hunting in Ahmedabad, Gujarat.',
    });
    this.metaSvc.updateTag({ name: 'keywords',
      content: 'IT companies Ahmedabad, software companies Ahmedabad, developer jobs Ahmedabad, tech jobs Gujarat, HR contacts Ahmedabad, Angular jobs Ahmedabad, React jobs Ahmedabad',
    });
    this.metaSvc.updateTag({ property: 'og:title',       content: 'Find IT Companies in Ahmedabad | Developer Job Directory' });
    this.metaSvc.updateTag({ property: 'og:description', content: 'Browse IT companies in Ahmedabad with HR contacts & tech stacks. Apply directly via email.' });
    this.metaSvc.updateTag({ property: 'og:url',         content: 'https://findcompany.netlify.app/' });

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
