import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { EducationalResource, EducationalResourcePayload } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ResourcesService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<EducationalResource>> {
    return this.api.get<PaginatedResponse<EducationalResource>>('/resources/', params);
  }

  get(id: number): Observable<EducationalResource> {
    return this.api.get<EducationalResource>(`/resources/${id}/`);
  }

  create(payload: EducationalResourcePayload): Observable<EducationalResource> {
    return this.api.post<EducationalResource>('/resources/', payload);
  }

  update(id: number, payload: EducationalResourcePayload): Observable<EducationalResource> {
    return this.api.patch<EducationalResource>(`/resources/${id}/`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/resources/${id}/`);
  }
}
