import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { Measurement } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class MeasurementsService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<Measurement>> {
    return this.api.get<PaginatedResponse<Measurement>>('/measurements/', params);
  }
}
