import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WorkflowStepperComponent } from './workflow-stepper.component';

describe('WorkflowStepperComponent', () => {
     let fixture: ComponentFixture<WorkflowStepperComponent>;
     let component: WorkflowStepperComponent;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [WorkflowStepperComponent],
               providers: [provideRouter([])],
          }).compileComponents();

          fixture = TestBed.createComponent(WorkflowStepperComponent);
          component = fixture.componentInstance;
     });

     it('should create', () => {
          fixture.componentRef.setInput('page', 'vault');
          fixture.detectChanges();
          expect(component).toBeTruthy();
     });

     it('should show lending workflow for vault and all loan steps', () => {
          fixture.componentRef.setInput('page', 'vault');
          fixture.detectChanges();

          expect(component.title()).toContain('Lending workflow');
          expect(component.visibleSteps().map(step => step.page)).toEqual(['vault', 'broker', 'loan']);
          expect(component.steps.length).toBe(5);
     });

     it('should show sponsorship workflow and sponsorship tabs', () => {
          fixture.componentRef.setInput('page', 'sponsorship');
          fixture.componentRef.setInput('activeTab', 'cosign');
          fixture.detectChanges();

          expect(component.title()).toContain('Sponsorship workflow');
          expect(component.visibleSteps().every(step => step.page === 'sponsorship')).toBeTrue();
          expect(component.tabHint()).toContain('sponsor signature');
     });

     it('should identify the active step', () => {
          fixture.componentRef.setInput('page', 'vault');
          fixture.detectChanges();
          const activeStep = component.steps.find(step => step.page === 'vault')!;

          expect(component.isActive(activeStep)).toBeTrue();
          expect(component.isActive(component.steps.find(step => step.page === 'loan')!)).toBeFalse();
     });

     it('reports ready state for completed lending stages', () => {
          fixture.componentRef.setInput('page', 'broker');
          fixture.componentRef.setInput('vaultReady', true);
          fixture.componentRef.setInput('brokerReady', true);
          fixture.componentRef.setInput('loanReady', false);
          fixture.detectChanges();

          expect(component.stepStatus(component.steps.find(step => step.page === 'vault')!)).toBe('ready');
          expect(component.stepStatus(component.steps.find(step => step.page === 'broker')!)).toBe('ready');
          expect(component.stepStatus(component.steps.find(step => step.page === 'loan')!)).toBe('pending');
     });

     it('should toggle open state and render tab hint', () => {
          fixture.componentRef.setInput('page', 'sponsorship');
          fixture.componentRef.setInput('activeTab', 'manage');
          fixture.detectChanges();

          component.open.set(false);
          fixture.detectChanges();
          expect(fixture.nativeElement.textContent).not.toContain('Establish or update');

          component.open.set(true);
          fixture.detectChanges();
          expect(fixture.nativeElement.textContent).toContain('Manage Sponsorship');
          expect(component.tabHint()).toContain('sponsor/sponsee relationship');
     });
});
