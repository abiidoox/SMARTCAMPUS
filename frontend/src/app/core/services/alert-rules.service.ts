import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { AlertRule, AlertRulePayload } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class AlertRulesService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<AlertRule>> {
    return this.api.get<PaginatedResponse<AlertRule>>('/alert-rules/', params);
  }

  get(id: number): Observable<AlertRule> {
    return this.api.get<AlertRule>(`/alert-rules/${id}/`);
  }

  create(payload: AlertRulePayload): Observable<AlertRule> {
    return this.api.post<AlertRule>('/alert-rules/', payload);
  }

  update(id: number, payload: AlertRulePayload): Observable<AlertRule> {
    return this.api.patch<AlertRule>(`/alert-rules/${id}/`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/alert-rules/${id}/`);
  }
}
