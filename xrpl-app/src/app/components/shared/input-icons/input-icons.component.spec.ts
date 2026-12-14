import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InputIconsComponent } from './input-icons.component';
import { provideIcons } from '@ng-icons/core';
import { heroXCircle, heroCheckCircle } from '@ng-icons/heroicons/outline';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('InputIconsComponent', () => {
  let component: InputIconsComponent;
  let fixture: ComponentFixture<InputIconsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputIconsComponent],
      providers: [
        provideIcons({ heroXCircle, heroCheckCircle }),
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InputIconsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
