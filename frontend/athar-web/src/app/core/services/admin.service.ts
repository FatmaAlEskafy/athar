import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminUser, CreateAccountRequest } from '../models/auth.models';

/** Account management, admin only. Every call answers 403 for a reviewer. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/admin`;

  getUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.url}/users`);
  }

  createAccount(body: CreateAccountRequest): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.url}/users`, body);
  }

  setActive(id: number, isActive: boolean): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.url}/users/${id}/active`, { isActive });
  }
}
