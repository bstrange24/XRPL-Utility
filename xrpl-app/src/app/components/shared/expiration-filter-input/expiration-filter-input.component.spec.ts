import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';

import { ExpirationFilterInputComponent } from './expiration-filter-input.component';

describe('ExpirationFilterInputComponent', () => {
  let component: ExpirationFilterInputComponent;
  let fixture: ComponentFixture<ExpirationFilterInputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpirationFilterInputComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExpirationFilterInputComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('value', null);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits date changes and clears the value', () => {
    let value: string | null | undefined;
    component.valueChange.subscribe((next) => value = next);
    component.onChange('2026-12-31');
    expect(value).toBe('2026-12-31');
    component.clear();
    expect(value).toBeNull();
  });

  it('initializes flatpickr', () => {
    component['initFlatpickr']();
    expect(component['picker']).toBeTruthy();
  });

  it('destroys the picker', () => {
    component['initFlatpickr']();
    component.ngOnDestroy();
    expect(component['picker']).toBeNull();
  });
});
