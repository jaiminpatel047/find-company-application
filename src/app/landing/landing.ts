import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { CompanyGrid } from './components/company-grid/company-grid';
import { Navbar } from './components/navbar/navbar';

@Component({
  selector: 'app-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CompanyGrid, Navbar],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  host: { '(window:keydown.control.l)': 'openLogin($event)' },
})
export class Landing implements OnInit {
  private readonly router = inject(Router);
  private readonly titleSvc = inject(Title);
  private readonly metaSvc = inject(Meta);

  ngOnInit(): void {
    this.setSearchEngineTags();
  }

  private setSearchEngineTags(): void {
    this.titleSvc.setTitle('Find IT Companies in Ahmedabad | Jobs & HR Contacts for Developers');
    this.metaSvc.updateTag({
      name: 'description',
      content:
        'Browse 100+ IT companies in Ahmedabad. Find HR contacts, tech stacks, and apply directly via email. The go-to directory for developers job hunting in Ahmedabad, Gujarat.',
    });
    this.metaSvc.updateTag({
      name: 'keywords',
      content:
        'IT companies Ahmedabad, software companies Ahmedabad, developer jobs Ahmedabad, tech jobs Gujarat, HR contacts Ahmedabad, Angular jobs Ahmedabad, React jobs Ahmedabad',
    });
    this.metaSvc.updateTag({
      property: 'og:title',
      content: 'Find IT Companies in Ahmedabad | Developer Job Directory',
    });
    this.metaSvc.updateTag({
      property: 'og:description',
      content:
        'Browse IT companies in Ahmedabad with HR contacts & tech stacks. Apply directly via email.',
    });
    this.metaSvc.updateTag({ property: 'og:url', content: 'https://findcampny.netlify.app/' });
  }

  protected openLogin(event: Event): void {
    event.preventDefault();
    this.router.navigate(['/login']);
  }
}
