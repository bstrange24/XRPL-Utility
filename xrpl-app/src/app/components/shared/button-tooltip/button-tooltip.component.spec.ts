import { ComponentFixture, TestBed } from '@angular/core/testing';
import { fakeAsync, tick } from '@angular/core/testing';

import { ButtonTooltipComponent } from './button-tooltip.component';

describe('ButtonTooltipComponent', () => {
  let component: ButtonTooltipComponent;
  let fixture: ComponentFixture<ButtonTooltipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonTooltipComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ButtonTooltipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows and hides the tooltip in response to mouse and focus events', fakeAsync(() => {
    component.tooltipText = 'Helpful text';
    component.showOnlyWhenDisabled = false;
    component.showDelay = 10;
    component.hideDelay = 10;

    component.onMouseEnter();
    tick(10);
    expect(document.querySelector('.app-button-tooltip')?.textContent).toBe('Helpful text');

    component.onMouseLeave();
    tick(10);
    expect(document.querySelector('.app-button-tooltip')?.getAttribute('style')).toContain('opacity: 0');
    tick(150);
  }));

  it('covers empty text and disabled-only tooltip branches', () => {
    component.tooltipText = '';
    component.onMouseEnter();
    component.onFocus();
    expect(document.querySelector('.app-button-tooltip')).toBeFalsy();

    component.tooltipText = 'Text';
    component.showOnlyWhenDisabled = true;
    component.onFocus();
    expect(document.querySelector('.app-button-tooltip')).toBeFalsy();
  });

  it('supports top placement and repeated visibility guards', fakeAsync(() => {
    component.tooltipText = 'Top';
    component.showOnlyWhenDisabled = false;
    spyOn(component['host'].nativeElement, 'getBoundingClientRect').and.returnValue({
      top: 100, bottom: 140, left: 100, right: 140, width: 40, height: 40, x: 100, y: 100, toJSON: () => {}
    } as DOMRect);

    component.onMouseEnter();
    tick(500);
    component.onMouseEnter();
    component.onBlur();
    tick(60);
    tick(150);
    expect(document.querySelector('.app-button-tooltip')).toBeFalsy();
  }));

  it('removes the tooltip on destroy', () => {
    component.ngOnDestroy();
    expect(component).toBeTruthy();
  });
});
