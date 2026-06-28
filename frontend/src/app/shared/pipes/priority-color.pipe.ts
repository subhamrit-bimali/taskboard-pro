import { Pipe, PipeTransform } from '@angular/core';
import { Priority } from '@core/models';

const COLOR_MAP: Record<Priority, string> = {
  low:      '#22c55e',
  medium:   '#f59e0b',
  high:     '#ef4444',
  critical: '#7c3aed',
};

/**
 * Usage: {{ task.priority | priorityColor }}
 * Returns a CSS hex color string for use in [style.color] or [style.background].
 */
@Pipe({ name: 'priorityColor', standalone: true })
export class PriorityColorPipe implements PipeTransform {
  transform(priority: Priority): string {
    return COLOR_MAP[priority] ?? '#94a3b8';
  }
}
