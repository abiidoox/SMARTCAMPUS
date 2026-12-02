import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { SimulatorStatus } from '../../core/models/campus.model';
import { SimulatorService } from '../../core/services/simulator.service';
import { ToastService } from '../../core/services/toast.service';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { ButtonComponent } from '../../shared/ui/button/button';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';

@Component({
  selector: 'app-simulator-page',
  imports: [BadgeComponent, ButtonComponent, IconComponent, PageHeaderComponent],
  template: `
    <app-page-header
      title="Simulator Console"
      description="Launch controlled demo telemetry for the registered campus sensors."
    >
      <app-button variant="outline" size="sm" [loading]="loading()" (click)="refresh()">
        <app-icon icon name="refresh-cw" [size]="15" /> Refresh
      </app-button>
    </app-page-header>

    <section class="card overflow-hidden" aria-labelledby="simulator-title">
      <div class="border-b border-line bg-surface-subtle px-5 py-4 sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <app-icon name="cpu" [size]="20" />
            </span>
            <div>
              <h2 id="simulator-title" class="section-title">IoT telemetry simulator</h2>
              <p class="mt-0.5 text-xs text-muted">Publishes demo measurements through Mosquitto.</p>
            </div>
          </div>
          <app-badge [tone]="status()?.running ? 'success' : 'neutral'" [dot]="true">
            {{ status()?.running ? 'Running' : 'Stopped' }}
          </app-badge>
        </div>
      </div>

      <div class="card-body">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-lg border border-line bg-surface-subtle p-4"><p class="text-xs text-muted">Registered sensors</p><p class="mt-1 text-2xl font-semibold text-ink">{{ status()?.sensor_count ?? '—' }}</p></div>
          <div class="rounded-lg border border-line bg-surface-subtle p-4"><p class="text-xs text-muted">Cycle interval</p><p class="mt-1 text-2xl font-semibold text-ink">{{ status()?.interval_seconds ?? '—' }}<span class="ml-1 text-sm font-medium text-muted">sec</span></p></div>
          <div class="rounded-lg border border-line bg-surface-subtle p-4"><p class="text-xs text-muted">Process ID</p><p class="mt-1 font-mono text-2xl font-semibold text-ink">{{ status()?.pid ?? '—' }}</p></div>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          @if (status()?.running) {
            <app-button variant="danger" [loading]="changing()" (click)="stop()"><app-icon icon name="x-circle" [size]="16" /> Stop simulator</app-button>
          } @else {
            <app-button [loading]="changing()" (click)="start()"><app-icon icon name="activity" [size]="16" /> Start simulator</app-button>
          }
          <p class="text-xs text-muted">Staff-only control. Measurements appear in the platform after the next cycle.</p>
        </div>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulatorPageComponent implements OnInit {
  private readonly simulator = inject(SimulatorService);
  private readonly toast = inject(ToastService);
  protected readonly status = signal<SimulatorStatus | null>(null);
  protected readonly loading = signal(false);
  protected readonly changing = signal(false);

  ngOnInit(): void { this.refresh(); }

  protected refresh(): void {
    this.loading.set(true);
    this.simulator.status().pipe(finalize(() => this.loading.set(false))).subscribe({ next: (value) => this.status.set(value), error: (error: unknown) => this.toast.error('Could not load simulator', ApiError.from(error).message) });
  }

  protected start(): void { this.change(this.simulator.start(), 'Simulator started'); }
  protected stop(): void { this.change(this.simulator.stop(), 'Simulator stopped'); }

  private change(request: ReturnType<SimulatorService['start']>, title: string): void {
    this.changing.set(true);
    request.pipe(finalize(() => this.changing.set(false))).subscribe({ next: (value) => { this.status.set(value); this.toast.success(title, value.running ? 'Demo telemetry is publishing.' : 'Demo telemetry has stopped.'); }, error: (error: unknown) => this.toast.error('Simulator action failed', ApiError.from(error).message) });
  }
}
