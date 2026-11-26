import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { ActiveAlertsResponse, Alert } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<Alert>> {
    return this.api.get<PaginatedResponse<Alert>>('/alerts/', params);
  }

  active(): Observable<ActiveAlertsResponse> {
    return this.api.get<ActiveAlertsResponse>('/alerts/active/');
  }

  acknowledge(id: number): Observable<Alert> {
    return this.api.post<Alert>(`/alerts/${id}/acknowledge/`, {});
  }
}
