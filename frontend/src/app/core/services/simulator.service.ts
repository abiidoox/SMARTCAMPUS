import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { SimulatorStatus } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class SimulatorService {
  private readonly api = inject(ApiClient);

  status(): Observable<SimulatorStatus> {
    return this.api.get<SimulatorStatus>('/simulator/');
  }

  start(): Observable<SimulatorStatus> {
    return this.api.post<SimulatorStatus>('/simulator/', {});
  }

  stop(): Observable<SimulatorStatus> {
    return this.api.delete<SimulatorStatus>('/simulator/');
  }
}
