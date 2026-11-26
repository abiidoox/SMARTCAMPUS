import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { DashboardData, MonitoringConfig } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiClient);

  get(): Observable<DashboardData> {
    return this.api.get<DashboardData>('/dashboard/');
  }

  monitoring(): Observable<MonitoringConfig> {
    return this.api.get<MonitoringConfig>('/monitoring/');
  }
}
