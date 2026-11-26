import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { Student, StudentPayload } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class StudentsService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<Student>> {
    return this.api.get<PaginatedResponse<Student>>('/students/', params);
  }

  get(id: number): Observable<Student> {
    return this.api.get<Student>(`/students/${id}/`);
  }

  create(payload: StudentPayload): Observable<Student> {
    return this.api.post<Student>('/students/', payload);
  }

  update(id: number, payload: StudentPayload): Observable<Student> {
    return this.api.patch<Student>(`/students/${id}/`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/students/${id}/`);
  }
}
