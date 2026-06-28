import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validates that two form controls have the same value.
 * Attach to the parent FormGroup, not the individual control.
 *
 * Usage: this.fb.group({ password: '', confirm: '' }, { validators: mustMatch('password', 'confirm') })
 */
export function mustMatch(controlName: string, matchingControlName: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const c1 = group.get(controlName);
    const c2 = group.get(matchingControlName);
    if (!c1 || !c2) return null;
    if (c1.value !== c2.value) {
      c2.setErrors({ mustMatch: true });
      return { mustMatch: true };
    }
    // clear the error if it was set by us (don't clear others)
    const errors = { ...c2.errors };
    delete errors['mustMatch'];
    c2.setErrors(Object.keys(errors).length ? errors : null);
    return null;
  };
}

/**
 * Validates an uppercase-only project key (e.g. "TBP", "DEV").
 * Allowed: A-Z and digits only, 2–8 chars.
 */
export function projectKey(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value as string;
    if (!val) return null;
    return /^[A-Z0-9]{2,8}$/.test(val) ? null : { projectKey: true };
  };
}

/**
 * Validates a hex color string (#RGB or #RRGGBB).
 */
export function hexColor(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value as string;
    if (!val) return null;
    return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(val) ? null : { hexColor: true };
  };
}

/**
 * Validates that a date is in the future.
 */
export function futureDate(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) return null;
    return new Date(val) > new Date() ? null : { futureDate: true };
  };
}
