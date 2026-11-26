import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PaginatedResponse, QueryParams } from '../models/api.model';
import { Room, RoomPayload } from '../models/campus.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class RoomsService {
  private readonly api = inject(ApiClient);

  list(params: QueryParams = {}): Observable<PaginatedResponse<Room>> {
    return this.api.get<PaginatedResponse<Room>>('/rooms/', params);
  }

  get(id: number): Observable<Room> {
    return this.api.get<Room>(`/rooms/${id}/`);
  }

  create(payload: RoomPayload): Observable<Room> {
    return this.api.post<Room>('/rooms/', payload);
  }

  update(id: number, payload: RoomPayload): Observable<Room> {
    return this.api.patch<Room>(`/rooms/${id}/`, payload);
  }

  delete(id: number): Observable<void> {
    return this.api.delete(`/rooms/${id}/`);
  }
}
