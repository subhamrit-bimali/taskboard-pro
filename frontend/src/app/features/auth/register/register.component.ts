import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { AuthActions } from '@store/auth/auth.actions';
import { selectAuthLoading, selectAuthError } from '@store/auth/auth.selectors';
import { mustMatch } from '@shared/validators/custom-validators';
import { AutoFocusDirective } from '@shared/directives/auto-focus.directive';

@Component({
  selector: 'tbp-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatCardModule, AutoFocusDirective,
  ],
  template: `
    <div class="auth-page">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Create your account</mat-card-title>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            @if (error$ | async; as error) {
              <div class="error-banner">{{ error }}</div>
            }

            <mat-form-field appearance="outline">
              <mat-label>Full name</mat-label>
              <input matInput formControlName="name" tbpAutoFocus />
              @if (form.get('name')?.invalid && form.get('name')?.touched) {
                <mat-error>Name must be 2–100 characters</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" />
              @if (form.get('email')?.hasError('email') && form.get('email')?.touched) {
                <mat-error>Enter a valid email</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" />
              @if (form.get('password')?.hasError('minlength')) {
                <mat-error>At least 8 characters</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Confirm password</mat-label>
              <input matInput type="password" formControlName="confirmPassword" />
              @if (form.get('confirmPassword')?.hasError('mustMatch')) {
                <mat-error>Passwords do not match</mat-error>
              }
            </mat-form-field>

            <button mat-flat-button color="primary" type="submit"
                    [disabled]="form.invalid || (loading$ | async)" class="submit-btn">
              @if (loading$ | async) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                Create Account
              }
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions>
          <span>Already have an account?</span>
          <a routerLink="/auth/login" mat-button color="primary">Sign In</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-page { min-height: 100vh; display:flex; align-items:center; justify-content:center; background:var(--mat-sys-surface-variant); }
    .auth-card { width:100%; max-width:420px; padding:16px; }
    .auth-form { display:flex; flex-direction:column; gap:12px; margin-top:16px; }
    .submit-btn { height:44px; }
    .error-banner { padding:12px; border-radius:8px; background:#fef2f2; color:#b91c1c; font-size:14px; }
    mat-card-actions { display:flex; align-items:center; padding:0 16px 16px; }
  `]
})
export class RegisterComponent {
  private fb    = inject(FormBuilder);
  private store = inject(Store);

  form = this.fb.group(
    {
      name:            ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email:           ['', [Validators.required, Validators.email]],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: mustMatch('password', 'confirmPassword') }
  );

  loading$ = this.store.select(selectAuthLoading);
  error$   = this.store.select(selectAuthError);

  submit(): void {
    if (this.form.invalid) return;
    const { name, email, password } = this.form.getRawValue();
    this.store.dispatch(AuthActions.register({ name: name!, email: email!, password: password! }));
  }
}
