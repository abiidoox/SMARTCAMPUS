import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { Sensor, SensorPayload } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class SensorsService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<Sensor>> {
    return this.api.get<PaginatedResponse<Sensor>>('/sensors/', params);
  }

  get(id: number): Observable<Sensor> {
    return this.api.get<Sensor>(`/sensors/${id}/`);
  }

  create(payload: SensorPayload): Observable<Sensor> {
    return this.api.post<Sensor>('/sensors/', payload);
  }

  update(id: number, payload: SensorPayload): Observable<Sensor> {
    return this.api.patch<Sensor>(`/sensors/${id}/`, payload);
  }

  deactivate(id: number): Observable<Sensor> {
    return this.api.post<Sensor>(`/sensors/${id}/deactivate/`, {});
  }
}
