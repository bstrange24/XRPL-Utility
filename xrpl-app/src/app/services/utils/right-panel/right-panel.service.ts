import { Injectable, Type, signal, computed } from '@angular/core';

export interface ExecutionStep {
     title: string;
     body: string;
}

export interface RightPanelConfig {
     mainComponent?: Type<any> | null;
     mainInputs?: Record<string, any>;

     summaryComponent?: Type<any> | null;
     summaryInputs?: Record<string, any>;
     summaryLabel?: string | (() => string) | null;
     executionSteps?: ExecutionStep[] | (() => ExecutionStep[]) | null;
}

@Injectable({ providedIn: 'root' })
export class RightPanelService {
     private readonly config = signal<RightPanelConfig>({});
     readonly component = computed(() => this.config().mainComponent ?? null);
     readonly inputs = computed(() => this.config().mainInputs ?? {});
     readonly summaryComponent = computed(() => this.config().summaryComponent ?? null);
     readonly summaryInputs = computed(() => this.config().summaryInputs ?? {});
     readonly summaryLabel = computed(() => {
          const label = this.config().summaryLabel;
          return typeof label === 'function' ? label() : (label ?? '');
     });
     readonly executionSteps = computed(() => {
          const steps = this.config().executionSteps;
          return typeof steps === 'function' ? steps() : (steps ?? []);
     });
     // Trigger to reset searches/filters when wallet changes
     private readonly _resetTrigger = signal(0);
     readonly resetTrigger = this._resetTrigger.asReadonly();

     setPanel(config: RightPanelConfig) {
          this.config.set({
               mainComponent: config.mainComponent ?? null,
               mainInputs: config.mainInputs ?? {},
               summaryComponent: config.summaryComponent ?? null,
               summaryInputs: config.summaryInputs ?? {},
               summaryLabel: config.summaryLabel ?? null,
               executionSteps: config.executionSteps ?? null,
          });
     }

     setMainPanel<T>(component: Type<T>, inputs: Record<string, any> = {}) {
          this.setPanel({
               mainComponent: component,
               mainInputs: inputs,
          });
     }

     resetFilters() {
          this._resetTrigger.update(v => v + 1);
     }

     clearPanel() {
          this.config.set({});
          this._resetTrigger.set(0);
     }

     clearSummary() {
          this.setPanel({
               mainComponent: this.component(),
               mainInputs: this.inputs(),
               executionSteps: this.config().executionSteps,
          });
     }

}
