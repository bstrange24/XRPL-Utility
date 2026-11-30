import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MptUpdateComponent } from './mpt-update.component';

describe('MptUpdateComponent', () => {
  let component: MptUpdateComponent;
  let fixture: ComponentFixture<MptUpdateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MptUpdateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MptUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
