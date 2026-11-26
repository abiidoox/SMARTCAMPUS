import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-campus-illustration',
  template: `
    <svg
      viewBox="0 0 420 190"
      fill="none"
      aria-hidden="true"
      class="block h-56 w-auto max-w-none drop-shadow-[0_18px_30px_rgba(15,23,42,0.18)] xl:h-72"
    >
      <path d="M40 151h340" stroke="currentColor" stroke-opacity=".18" />
      <path d="M88 151V82h106v69M217 151V54h115v97" stroke="currentColor" stroke-opacity=".52" />
      <path d="M76 82h130M205 54h139" stroke="currentColor" stroke-opacity=".32" />
      <path d="M97 96h18v18H97zM137 96h18v18h-18zM97 124h18v18H97zM137 124h18v18h-18z" fill="currentColor" fill-opacity=".14" />
      <path d="M232 70h22v20h-22zM274 70h22v20h-22zM232 105h22v20h-22zM274 105h22v20h-22z" fill="currentColor" fill-opacity=".14" />
      <path d="M40 46c42 0 42 54 84 54s42-42 84-42 42 60 84 60 42-33 88-33" stroke="#818cf8" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="4 6" />
      <circle cx="40" cy="46" r="5" fill="#818cf8" />
      <circle cx="124" cy="100" r="5" fill="#34d399" />
      <circle cx="208" cy="58" r="5" fill="#818cf8" />
      <circle cx="292" cy="118" r="5" fill="#fbbf24" />
      <circle cx="380" cy="85" r="5" fill="#818cf8" />
      <rect x="319" y="17" width="73" height="42" rx="7" fill="#ffffff" fill-opacity=".1" stroke="currentColor" stroke-opacity=".2" />
      <path d="M333 45l9-8 8 4 11-13 8 5" stroke="#a5b4fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="333" cy="45" r="2.5" fill="#a5b4fc" />
      <path d="M51 166h92M159 166h54M228 166h76M319 166h50" stroke="currentColor" stroke-opacity=".16" stroke-linecap="round" />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampusIllustrationComponent {}
