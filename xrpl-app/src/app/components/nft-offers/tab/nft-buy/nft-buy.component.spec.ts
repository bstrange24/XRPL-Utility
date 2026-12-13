import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

import { NftBuyComponent } from './nft-buy.component';

describe('NftBuyComponent', () => {
  let component: NftBuyComponent;
  let fixture: ComponentFixture<NftBuyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NftBuyComponent],
      providers: [
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(NftBuyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
