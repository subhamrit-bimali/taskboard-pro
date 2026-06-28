import { Directive, ElementRef, AfterViewInit, Input, inject } from '@angular/core';

/**
 * Auto-focuses the host element after view init.
 * Accepts an optional delay (ms) to handle cases where
 * the element is inside a dialog that animates in.
 *
 * Usage: <input tbpAutoFocus />
 *        <input [tbpAutoFocus]="200" />  (delay 200ms)
 */
@Directive({
  selector: '[tbpAutoFocus]',
  standalone: true,
})
export class AutoFocusDirective implements AfterViewInit {
  @Input('tbpAutoFocus') delay: number | '' = 0;

  private el = inject(ElementRef<HTMLElement>);

  ngAfterViewInit(): void {
    const ms = typeof this.delay === 'number' ? this.delay : 0;
    setTimeout(() => this.el.nativeElement.focus(), ms);
  }
}
