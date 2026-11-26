import { Injectable, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { Room, Sensor } from '../models/campus.model';
import { RoomsService } from './rooms.service';
import { SensorsService } from './sensors.service';

@Injectable({ providedIn: 'root' })
export class LookupService {
  private readonly roomsService = inject(RoomsService);
  private readonly sensorsService = inject(SensorsService);

  readonly rooms = signal<Room[]>([]);
  readonly sensors = signal<Sensor[]>([]);
  readonly roomsLoading = signal(false);
  readonly sensorsLoading = signal(false);

  private roomsLoaded = false;
  private sensorsLoaded = false;

  loadRooms(force = false): void {
    if (this.roomsLoading() || (this.roomsLoaded && !force)) {
      return;
    }
    this.roomsLoading.set(true);
    this.roomsService
      .list({ page_size: 200, ordering: 'code' })
      .pipe(finalize(() => this.roomsLoading.set(false)))
      .subscribe({
        next: (response) => {
          this.rooms.set(response.results);
          this.roomsLoaded = true;
        },
        error: () => {
          this.roomsLoaded = false;
        },
      });
  }

  loadSensors(force = false): void {
    if (this.sensorsLoading() || (this.sensorsLoaded && !force)) {
      return;
    }
    this.sensorsLoading.set(true);
    this.sensorsService
      .list({ page_size: 200, ordering: 'device_id' })
      .pipe(finalize(() => this.sensorsLoading.set(false)))
      .subscribe({
        next: (response) => {
          this.sensors.set(response.results);
          this.sensorsLoaded = true;
        },
        error: () => {
          this.sensorsLoaded = false;
        },
      });
  }
}
