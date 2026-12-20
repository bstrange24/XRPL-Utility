import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { SponsorshipRequirementInfoComponent } from './sponsorship-requirement-info.component';

describe('SponsorshipRequirementInfoComponent', () => {
     it('creates with theme and expand state', () => {
          TestBed.configureTestingModule({
               providers: [
                    { provide: ThemeService, useValue: { darkMode$: new BehaviorSubject(false) } },
               ],
          });
          const component = TestBed.runInInjectionContext(() => new SponsorshipRequirementInfoComponent());
          expect(component).toBeTruthy();
          expect(component.isExpanded()).toBeTrue();
          component.isExpanded.set(false);
          expect(component.isExpanded()).toBeFalse();
     });
});
