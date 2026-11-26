import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { MonitoringConfig } from '../../core/models/campus.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { ButtonComponent } from '../../shared/ui/button/button';
import { ButtonLinkComponent } from '../../shared/ui/button/button-link';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state';
import { IconComponent } from '../../shared/ui/icon/icon';
import { InlineAlertComponent } from '../../shared/ui/inline-alert/inline-alert';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton';

@Component({
  selector: 'app-monitoring-page',
  imports: [
    ButtonComponent,
    ButtonLinkComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    IconComponent,
    InlineAlertComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  template: `
    <app-page-header
      title="Monitoring"
      description="Embedded Grafana dashboards for time-series campus telemetry."
    >
      <app-button variant="outline" [loading]="loading()" (click)="load()">
        <app-icon icon name="refresh-cw" [size]="16" />
        Refresh
      </app-button>
      @if (grafanaUrl()) {
        <app-button-link [href]="grafanaUrl()" [external]="true">
          <app-icon icon name="external-link" [size]="16" />
          Open in Grafana
        </app-button-link>
      }
    </app-page-header>

    @if (error() && !config()) {
      <div class="card">
        <app-error-state [error]="error()" (retry)="load()" />
      </div>
    } @else if (!config()) {
      <div class="card p-5">
        <app-skeleton width="30%" height="1rem" />
        <app-skeleton width="100%" height="26rem" class="mt-4" />
      </div>
    } @else if (!grafanaUrl()) {
      <div class="card">
        <app-empty-state
          icon="activity"
          title="Monitoring dashboard not configured"
          description="Set GRAFANA_DASHBOARD_URL on the backend to embed a Grafana dashboard here."
        />
      </div>
    } @else {
      <div class="mb-4">
        <app-inline-alert tone="info" title="Embedded dashboard">
          This view is rendered directly by Grafana. If the dashboard does not load,
          embedding may be disabled on the Grafana instance — use
          <a
            [href]="grafanaUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium underline underline-offset-2"
            >Open in Grafana</a
          >.
        </app-inline-alert>
      </div>

      <section class="card overflow-hidden" aria-labelledby="grafana-title">
        <div class="card-header">
          <div class="min-w-0">
            <h2 id="grafana-title" class="section-title">Grafana dashboard</h2>
            <p class="mt-0.5 truncate text-xs text-muted">
              {{ grafanaUrl() }}
            </p>
          </div>
          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 text-xs font-medium text-ink-soft shadow-xs transition-colors hover:bg-surface-subtle"
            (click)="reloadFrame()"
          >
            <app-icon name="refresh-cw" [size]="13" />
            Reload frame
          </button>
        </div>

        <div class="relative bg-surface-subtle">
          @if (frameLoading()) {
            <div class="absolute inset-0 z-10 flex items-center justify-center bg-surface">
              <div class="flex items-center gap-2 text-sm text-muted">
                <app-icon name="spinner" [size]="16" class="animate-spin" />
                Loading Grafana dashboard…
              </div>
            </div>
          }

          @if (frameUrl()) {
            <iframe
              [src]="frameUrl()"
              title="Grafana campus monitoring dashboard"
              class="h-[72vh] min-h-[480px] w-full border-0"
              (load)="frameLoading.set(false)"
            ></iframe>
          }
        </div>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitoringPageComponent implements OnInit {
  private readonly dashboard = inject(DashboardService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly config = signal<MonitoringConfig | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly frameUrl = signal<SafeResourceUrl | null>(null);
  protected readonly frameLoading = signal(true);
  protected readonly grafanaUrl = computed(() => this.config()?.grafana_url ?? '');

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const config = await firstValueFrom(this.dashboard.monitoring());
      this.config.set(config);
      this.frameUrl.set(this.safeFrameUrl(config.grafana_url));
    } catch (error) {
      this.error.set(ApiError.from(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected reloadFrame(): void {
    const url = this.grafanaUrl();
    if (!url) {
      return;
    }
    this.frameLoading.set(true);
    this.frameUrl.set(null);
    setTimeout(() => this.frameUrl.set(this.safeFrameUrl(url)), 50);
  }

  private safeFrameUrl(value: string): SafeResourceUrl | null {
    if (!value) {
      return null;
    }
    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return null;
      }
      return this.sanitizer.bypassSecurityTrustResourceUrl(url.toString());
    } catch {
      return null;
    }
  }
}
