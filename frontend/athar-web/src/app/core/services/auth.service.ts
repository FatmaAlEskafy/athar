import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, UserDto } from '../models/auth.models';

interface AuthState {
  token: string;
  expiresAtUtc: string;
  user: UserDto;
}

const STORAGE_KEY = 'athar.auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/auth`;

  private readonly state = signal<AuthState | null>(this.readStoredState());

  readonly currentUser = computed(() => this.state()?.user ?? null);
  readonly token = computed(() => this.state()?.token ?? null);

  readonly isLoggedIn = computed(() => {
    const current = this.state();
    return current !== null && new Date(current.expiresAtUtc).getTime() > Date.now();
  });

  readonly isAuthority = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'Authority' || role === 'Admin';
  });

  /** Admin does everything the reviewer does, and also manages accounts. */
  readonly isAdmin = computed(() => this.currentUser()?.role === 'Admin');

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.url}/login`, credentials).pipe(
      tap((response) => this.persist(response))
    );
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.url}/register`, payload).pipe(
      tap((response) => this.persist(response))
    );
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.state.set(null);
  }

  private persist(response: AuthResponse): void {
    const next: AuthState = {
      token: response.token,
      expiresAtUtc: response.expiresAtUtc,
      user: response.user
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.state.set(next);
  }

  private readStoredState(): AuthState | null {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as AuthState;

      if (!parsed.token || new Date(parsed.expiresAtUtc).getTime() <= Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }

      return parsed;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }
}
