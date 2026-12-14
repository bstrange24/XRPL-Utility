import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SortControlComponent } from './sort-control.component';
import { provideIcons } from '@ng-icons/core';

describe('SortControlComponent', () => {
  let component: SortControlComponent;
  let fixture: ComponentFixture<SortControlComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SortControlComponent],
      providers: [provideIcons({})]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SortControlComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', []);
    fixture.componentRef.setInput('sortKey', '');
    fixture.componentRef.setInput('direction', 'asc');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits the selected key and current direction', () => {
    let emitted: any;
    component.sortChange.subscribe((event) => emitted = event);
    component.onSortKeyChange({ target: { value: 'label' } } as unknown as Event);
    expect(emitted).toEqual({ key: 'label', direction: 'asc' });
  });

  it('toggles from ascending to descending and preserves the key', () => {
    let emitted: any;
    component.sortChange.subscribe((event) => emitted = event);
    component.toggleDirection();
    expect(emitted).toEqual({ key: '', direction: 'desc' });
  });
});
