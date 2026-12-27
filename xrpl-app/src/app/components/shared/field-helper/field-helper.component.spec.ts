import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { FieldHelperComponent } from './field-helper.component';

describe('FieldHelperComponent', () => {
  let component: FieldHelperComponent;
  let fixture: ComponentFixture<FieldHelperComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldHelperComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FieldHelperComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render field help as a fixed tooltip popover', fakeAsync(() => {
    const wrapper = document.createElement('div');
    const button = document.createElement('button');
    button.innerHTML = '<ng-icon name="heroInformationCircle"></ng-icon>';
    wrapper.append(button);
    document.body.append(wrapper);
    wrapper.append(fixture.nativeElement);

    component.show.set(true);
    component.items = ['Helpful context'];
    fixture.detectChanges();
    tick();

    const popover = fixture.nativeElement.querySelector('[role="tooltip"]') as HTMLElement;

    expect(popover).toBeTruthy();
    expect(popover.classList).toContain('field-helper-popover');
    expect(component.popupPosition().arrowLeft).toBeGreaterThanOrEqual(14);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(component.popupId);

    wrapper.remove();
  }));

  it('should close the popover when clicking outside', fakeAsync(() => {
    component.show.set(true);
    fixture.detectChanges();
    tick();

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    tick();

    expect(component.show()).toBeFalse();
  }));
});
