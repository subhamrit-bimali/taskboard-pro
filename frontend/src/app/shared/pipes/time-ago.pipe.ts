import { Pipe, PipeTransform, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { interval, Subscription } from 'rxjs';

/**
 * Converts a date string into a human-readable relative time ("2 min ago").
 * Auto-refreshes every 30 seconds so the display stays current.
 *
 * Usage: {{ comment.created_at | timeAgo }}
 */
@Pipe({ name: 'timeAgo', standalone: true, pure: false })
export class TimeAgoPipe implements PipeTransform, OnDestroy {
  private cdr = inject(ChangeDetectorRef);
  private sub?: Subscription;
  private lastValue?: string;

  transform(value: string | Date | null): string {
    if (!value) return '';

    const date = value instanceof Date ? value : new Date(value);
    if (!this.sub) {
      this.sub = interval(30_000).subscribe(() => this.cdr.markForCheck());
    }
    return this.format(date);
  }

  private format(date: Date): string {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60)   return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return date.toLocaleDateString();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
