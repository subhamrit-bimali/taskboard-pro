import { Directive, ElementRef, EventEmitter, HostListener, Output, inject } from '@angular/core';

/**
 * Emits when the user clicks anywhere outside the host element.
 * Useful for dropdowns and popovers.
 *
 * Usage: <div (tbpClickOutside)="close()">...</div>
 */
@Directive({
  selector: '[tbpClickOutside]',
  standalone: true,
})
export class ClickOutsideDirective {
  @Output() tbpClickOutside = new EventEmitter<void>();

  private el = inject(ElementRef<HTMLElement>);

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.tbpClickOutside.emit();
    }
  }
}
