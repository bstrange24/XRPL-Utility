import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToggleSliderComponent } from './toggle-slider.component';

describe('ToggleSliderComponent', () => {
  let component: ToggleSliderComponent;
  let fixture: ComponentFixture<ToggleSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToggleSliderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ToggleSliderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits the checked state when enabled', () => {
    let value: boolean | undefined;
    component.checkedChange.subscribe((checked) => value = checked);
    component.disabled = false;
    component.onChange({ target: { checked: true }, preventDefault: () => {} } as unknown as Event);
    expect(value).toBeTrue();
  });

  it('prevents changes and does not emit while disabled', () => {
    let prevented = false;
    let emitted = false;
    component.checkedChange.subscribe(() => emitted = true);
    component.disabled = true;
    component.onChange({
      target: { checked: true },
      preventDefault: () => prevented = true,
    } as unknown as Event);
    expect(prevented).toBeTrue();
    expect(emitted).toBeFalse();
  });
});
