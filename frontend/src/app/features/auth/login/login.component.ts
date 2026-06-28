import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { AuthActions } from '@store/auth/auth.actions';
import { selectAuthLoading, selectAuthError } from '@store/auth/auth.selectors';
import { AutoFocusDirective } from '@shared/directives/auto-focus.directive';

@Component({
  selector: 'tbp-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatCardModule,
    AutoFocusDirective,
  ],
  template: `
    <div class="auth-page">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Sign in to TaskBoard Pro</mat-card-title>
          <mat-card-subtitle>Manage projects and tasks with your team</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">

            @if (error$ | async; as error) {
              <div class="error-banner" role="alert">
                <mat-icon>error_outline</mat-icon>
                {{ error }}
              </div>
            }

            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email"
                     autocomplete="email" tbpAutoFocus />
              @if (form.get('email')?.hasError('required') && form.get('email')?.touched) {
                <mat-error>Email is required</mat-error>
              }
              @if (form.get('email')?.hasError('email')) {
                <mat-error>Enter a valid email</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput [type]="showPassword ? 'text' : 'password'"
                     formControlName="password" autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button"
                      (click)="showPassword = !showPassword">
                <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
                <mat-error>Password is required</mat-error>
              }
            </mat-form-field>

            <button mat-flat-button color="primary" type="submit"
                    [disabled]="form.invalid || (loading$ | async)"
                    class="submit-btn">
              @if (loading$ | async) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                Sign In
              }
            </button>

          </form>
        </mat-card-content>

        <mat-card-actions>
          <span>Don't have an account?</span>
          <a routerLink="/auth/register" mat-button color="primary">Sign Up</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--mat-sys-surface-variant);
    }
    .auth-card { width: 100%; max-width: 420px; padding: 16px; }
    .auth-form { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
    .submit-btn { height: 44px; }
    .error-banner {
      display: flex; align-items: center; gap: 8px;
      padding: 12px; border-radius: 8px;
      background: #fef2f2; color: #b91c1c; font-size: 14px;
    }
    mat-card-actions { display: flex; align-items: center; padding: 0 16px 16px; }
  `]
})
export class LoginComponent {
  private fb    = inject(FormBuilder);
  private store = inject(Store);

  showPassword = false;

  form = this.fb.group({
    email:    ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  loading$ = this.store.select(selectAuthLoading);
  error$   = this.store.select(selectAuthError);

  submit(): void {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.store.dispatch(AuthActions.login({ email: email!, password: password! }));
  }
}
