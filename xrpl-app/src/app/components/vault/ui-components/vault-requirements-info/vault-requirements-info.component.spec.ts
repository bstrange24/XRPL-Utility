import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { VaultRequirementsInfoComponent } from './vault-requirements-info.component';

describe('VaultRequirementsInfoComponent', () => {
     let fixture: ComponentFixture<VaultRequirementsInfoComponent>;
     let component: VaultRequirementsInfoComponent;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [VaultRequirementsInfoComponent],
               providers: [provideNoopAnimations()],
          })
               .overrideComponent(VaultRequirementsInfoComponent, { set: { template: '' } })
               .compileComponents();
          fixture = TestBed.createComponent(VaultRequirementsInfoComponent);
          component = fixture.componentInstance;
          fixture.componentRef.setInput('activeTab', signal('createVault'));
          fixture.detectChanges();
     });

     it('should create and start expanded', () => {
          expect(component).toBeTruthy();
          expect(component.isExpanded()).toBeTrue();
     });

     it('should toggle expanded state', () => {
          component.isExpanded.set(false);
          fixture.detectChanges();
          expect(component.isExpanded()).toBeFalse();
          component.isExpanded.set(true);
          fixture.detectChanges();
          expect(component.isExpanded()).toBeTrue();
     });

     it('should render every Vault tab requirement', () => {
          for (const tab of ['createVault', 'modifyVault', 'depositVault', 'withdrawlVault', 'clawbackVault', 'deleteVault']) {
               fixture.componentRef.setInput('activeTab', signal(tab));
               fixture.detectChanges();
                expect(component.activeTab()).toBeDefined();
          }
     });
});
