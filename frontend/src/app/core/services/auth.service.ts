import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError, throwError } from 'rxjs';
import { environment } from '@env/environment';
import { AuthResponse, TokenPair, User } from '../models';

const ACCESS_TOKEN_KEY  = 'tbp_access';
const REFRESH_TOKEN_KEY = 'tbp_refresh';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http   = inject(HttpClient);
  private router = inject(Router);

  // Angular 17 Signals — the single source of truth for the current user
  private _user   = signal<User | null>(this.loadUser());
  private _loading = signal(false);

  readonly user     = this._user.asReadonly();
  readonly loading  = this._loading.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly isAdmin    = computed(() => this._user()?.role === 'admin');

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  register(name: string, email: string, password: string) {
    return this.http.post<{ data: AuthResponse }>(`${environment.apiUrl}/auth/register`, { name, email, password })
      .pipe(tap(res => this.handleAuthResponse(res.data)));
  }

  login(email: string, password: string) {
    return this.http.post<{ data: AuthResponse }>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap(res => this.handleAuthResponse(res.data)));
  }

  logout() {
    return this.http.post(`${environment.apiUrl}/auth/logout`, {}).pipe(
      tap(() => this.clearSession()),
      catchError(err => {
        this.clearSession(); // always clear locally
        return throwError(() => err);
      })
    );
  }

  refreshTokens() {
    const token = this.refreshToken;
    if (!token) return throwError(() => new Error('no refresh token'));

    return this.http.post<{ data: TokenPair }>(`${environment.apiUrl}/auth/refresh`, { refresh_token: token })
      .pipe(tap(res => this.storeTokens(res.data)));
  }

  loadCurrentUser() {
    return this.http.get<{ data: User }>(`${environment.apiUrl}/auth/me`)
      .pipe(tap(res => this._user.set(res.data)));
  }

  private handleAuthResponse(res: AuthResponse) {
    this.storeTokens(res.tokens);
    this._user.set(res.user);
    localStorage.setItem('tbp_user', JSON.stringify(res.user));
  }

  private storeTokens(tokens: TokenPair) {
    localStorage.setItem(ACCESS_TOKEN_KEY,  tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  }

  private clearSession() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem('tbp_user');
    this._user.set(null);
    this.router.navigate(['/auth/login']);
  }

  private loadUser(): User | null {
    try {
      const raw = localStorage.getItem('tbp_user');
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
