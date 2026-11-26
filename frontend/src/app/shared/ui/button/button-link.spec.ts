import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ButtonLinkComponent } from './button-link';

describe('ButtonLinkComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonLinkComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders an external href without dropping it', () => {
    const fixture = TestBed.createComponent(ButtonLinkComponent);
    fixture.componentRef.setInput('href', 'http://localhost:3000/dashboard');
    fixture.componentRef.setInput('external', true);
    fixture.detectChanges();

    const anchor = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe('http://localhost:3000/dashboard');
    expect(anchor.getAttribute('target')).toBe('_blank');
  });

  it('renders a routerLink as an accessible href', () => {
    const fixture = TestBed.createComponent(ButtonLinkComponent);
    fixture.componentRef.setInput('routerLink', '/monitoring');
    fixture.detectChanges();

    const anchor = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe('/monitoring');
  });
});
