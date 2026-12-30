import { Component, DestroyRef, ElementRef, HostListener, Input, ViewChild, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
     selector: 'app-field-helper',
     standalone: true,
     imports: [CommonModule, LucideAngularModule],
     templateUrl: './field-helper.component.html',
     styleUrl: './field-helper.component.css',
})
export class FieldHelperComponent {
     private static nextId = 0;
     private readonly elementRef = inject(ElementRef<HTMLElement>);
     private readonly destroyRef = inject(DestroyRef);
     readonly popupId = `field-helper-popup-${FieldHelperComponent.nextId++}`;
     @Input() title = 'Help';
     @Input() items: string[] = [];
     @Input() show = signal(false);
     @ViewChild('popover') popover?: ElementRef<HTMLElement>;
     readonly popupPosition = signal({ top: 0, left: 0, arrowLeft: 18, placement: 'bottom', ready: false });
     private anchor: HTMLButtonElement | null = null;
     private readonly reposition = () => {
          if (this.show()) this.updatePosition();
     };

     constructor() {
          effect(() => {
               if (!this.show()) {
                    this.anchor?.setAttribute('aria-expanded', 'false');
                    this.popupPosition.update(position => ({ ...position, ready: false }));
                    return;
               }

               queueMicrotask(() => {
                    this.anchor = this.findAnchor();
                    this.anchor?.setAttribute('aria-expanded', 'true');
                    this.anchor?.setAttribute('aria-controls', this.popupId);
                    requestAnimationFrame(() => this.updatePosition());
               });
          });

          document.addEventListener('scroll', this.reposition, true);
          this.destroyRef.onDestroy(() => document.removeEventListener('scroll', this.reposition, true));
     }

     @HostListener('document:pointerdown', ['$event'])
     onDocumentPointerDown(event: PointerEvent): void {
          if (!this.show()) return;
          const target = event.target as Node | null;
          const anchor = this.anchor ?? this.findAnchor();
          if (!target || this.elementRef.nativeElement.contains(target) || anchor?.contains(target)) return;
          this.show.set(false);
     }

     @HostListener('document:keydown.escape')
     onEscape(): void {
          if (this.show()) this.show.set(false);
     }

     @HostListener('window:resize')
     onResize(): void {
          this.updatePosition();
     }

     private findAnchor(): HTMLButtonElement | null {
          const host = this.elementRef.nativeElement;
          let container: HTMLElement | null = host.parentElement;

          while (container) {
               const candidates = Array.from(container.querySelectorAll<HTMLElement>('button'))
                    .filter(button => Boolean(button.querySelector('ng-icon[name="heroInformationCircle"]')))
                    .filter(button => Boolean(button.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING));
               if (candidates.length) return candidates[candidates.length - 1] as HTMLButtonElement;
               container = container.parentElement;
          }

          return null;
     }

     private updatePosition(): void {
          if (!this.show()) return;
          const anchor = this.anchor ?? this.findAnchor();
          const popover = this.popover?.nativeElement;
          if (!anchor || !popover) return;

          const anchorRect = anchor.getBoundingClientRect();
          const viewportPadding = 12;
          const gap = 8;
          const isMobile = window.matchMedia('(max-width: 820px)').matches;
          const containerRect = isMobile
               ? anchor.closest('form')?.getBoundingClientRect() ?? anchor.closest('.card-section')?.getBoundingClientRect() ?? null
               : null;
          const horizontalMin = containerRect ? Math.max(viewportPadding, containerRect.left + viewportPadding) : viewportPadding;
          const horizontalMax = containerRect ? Math.min(window.innerWidth - viewportPadding, containerRect.right - viewportPadding) : window.innerWidth - viewportPadding;
          const verticalMin = containerRect ? Math.max(viewportPadding, containerRect.top + viewportPadding) : viewportPadding;
          const verticalMax = containerRect ? Math.min(window.innerHeight - viewportPadding, containerRect.bottom - viewportPadding) : window.innerHeight - viewportPadding;
          popover.style.maxWidth = `${Math.max(0, horizontalMax - horizontalMin)}px`;
          popover.style.maxHeight = containerRect ? `${Math.max(0, verticalMax - verticalMin)}px` : '';
          popover.style.overflowY = containerRect ? 'auto' : '';

          const width = Math.min(popover.offsetWidth, horizontalMax - horizontalMin);
          const height = popover.offsetHeight;
          const anchorCenter = anchorRect.left + anchorRect.width / 2;
          const preferredArrowCenter = 20;
          const left = Math.min(
               Math.max(anchorCenter - preferredArrowCenter, horizontalMin),
               horizontalMax - width
          );
          const placeAbove = anchorRect.bottom + gap + height > verticalMax;
          const top = placeAbove
               ? Math.max(verticalMin, anchorRect.top - height - gap)
               : Math.min(verticalMax - height, anchorRect.bottom + gap);

          this.popupPosition.set({
               top,
               left,
               arrowLeft: Math.min(Math.max(anchorCenter - left - 5, 8), width - 18),
               placement: placeAbove ? 'top' : 'bottom',
               ready: true,
          });
     }
}
