import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { XrplService } from '../../../services/xrpl-services/xrpl.service';
import { NetworkService } from '../../../services/utils/network/network-service';

interface Amendment {
     id: string;
     name: string;
     enabled: boolean;
     supported: boolean;
     retired: boolean;
}

type AmendmentFilter = 'all' | 'enabled' | 'disabled';

const amendmentRegistryUrl = 'https://raw.githubusercontent.com/XRPLF/xrpl-dev-portal/master/resources/known-amendments.md';
const retiredAmendmentsCacheKey = 'xrpl-retired-amendments';
const retiredAmendmentsCacheMaxAge = 24 * 60 * 60 * 1000;

@Component({
     selector: 'app-amendments',
     standalone: true,
     imports: [CommonModule, NgIconComponent],
     templateUrl: './amendments.component.html',
     styleUrl: './amendments.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmendmentsComponent {
     private readonly xrplService = inject(XrplService);
     private readonly networkService = inject(NetworkService);
     private loadRevision = 0;

     readonly networkName = signal('');
     readonly loading = signal(false);
     readonly error = signal('');
     readonly query = signal('');
     readonly statusFilter = signal<AmendmentFilter>('all');
     readonly amendments = signal<Amendment[]>([]);
     readonly updatedAt = signal<Date | null>(null);

     readonly filteredAmendments = computed(() => {
          const query = this.query().trim().toLowerCase();
          const statusFilter = this.statusFilter();
          return this.amendments().filter(amendment => {
               if (statusFilter === 'enabled' && !amendment.enabled) return false;
               if (statusFilter === 'disabled' && amendment.enabled) return false;
               if (!query) return true;
               return amendment.name.toLowerCase().includes(query) || amendment.id.toLowerCase().includes(query);
          });
     });

     readonly enabledAmendments = computed(() => this.filteredAmendments().filter(amendment => amendment.enabled));
     readonly disabledAmendments = computed(() => this.filteredAmendments().filter(amendment => !amendment.enabled));
     readonly enabledTotal = computed(() => this.amendments().filter(amendment => amendment.enabled).length);
     readonly disabledTotal = computed(() => this.amendments().filter(amendment => !amendment.enabled).length);

     constructor() {
          effect(() => {
               this.networkService.networkRevision();
               void this.loadAmendments();
          });
     }

     async loadAmendments(): Promise<void> {
          const revision = ++this.loadRevision;
          const selectedNetwork = this.xrplService.getNetworkName();
          this.networkName.set(selectedNetwork);
          this.amendments.set([]);
          this.updatedAt.set(null);
          this.loading.set(true);
          this.error.set('');

          try {
               const [client, retiredAmendments] = await Promise.all([this.xrplService.getClient(), this.loadRetiredAmendments()]);
               const response = await client.request({ command: 'feature' });
               const features = 'features' in response.result ? response.result.features : {};
               if (revision !== this.loadRevision) return;

               this.amendments.set(
                    Object.entries(features)
                         .map(([id, feature]) => {
                              const retired = retiredAmendments.has(feature.name);
                              return { id, ...feature, enabled: feature.enabled || retired, retired };
                         })
                         .sort((a, b) => a.name.localeCompare(b.name)),
               );
               this.updatedAt.set(new Date());
          } catch (error) {
               if (revision !== this.loadRevision) return;
               this.amendments.set([]);
               this.error.set(`Unable to load amendments for ${selectedNetwork}: ${this.getErrorMessage(error)}`);
          } finally {
               if (revision === this.loadRevision) this.loading.set(false);
          }
     }

     updateQuery(event: Event): void {
          this.query.set((event.target as HTMLInputElement).value);
     }

     setStatusFilter(filter: AmendmentFilter): void {
          this.statusFilter.set(filter);
     }

     onFilterKeyDown(event: KeyboardEvent, filter: AmendmentFilter): void {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          this.setStatusFilter(filter);
     }

     getAmendmentUrl(name: string): string {
          return `https://xrpl.org/resources/known-amendments#${name.toLowerCase()}`;
     }

     private async loadRetiredAmendments(): Promise<Set<string>> {
          const cached = this.getCachedRetiredAmendments();
          if (cached?.fresh) return cached.names;

          try {
               const response = await fetch(amendmentRegistryUrl);
               if (!response.ok) throw new Error(`XRPL amendment registry returned ${response.status}.`);

               const markdown = await response.text();
               const names = new Set<string>();
               for (const section of markdown.split(/^(?=#{2,3}\s+)/m)) {
                    const heading = /^#{2,3}\s+([^\r\n]+)/.exec(section);
                    if (heading && /Pre-amendment functionality retired\?\s*\|\s*Yes\s*\|/i.test(section)) {
                         names.add(heading[1].trim());
                    }
               }

               if (!names.size) throw new Error('XRPL amendment registry did not contain retirement metadata.');

               localStorage.setItem(
                    retiredAmendmentsCacheKey,
                    JSON.stringify({
                         updatedAt: Date.now(),
                         names: [...names],
                    }),
               );
               return names;
          } catch (error) {
               if (cached) return cached.names;
               throw error;
          }
     }

     private getCachedRetiredAmendments(): { names: Set<string>; fresh: boolean } | null {
          try {
               const cached = JSON.parse(localStorage.getItem(retiredAmendmentsCacheKey) || 'null');
               if (!cached || !Array.isArray(cached.names) || typeof cached.updatedAt !== 'number') return null;

               const names = cached.names.filter((name: unknown): name is string => typeof name === 'string');
               if (!names.length) return null;

               return {
                    names: new Set(names),
                    fresh: Date.now() - cached.updatedAt < retiredAmendmentsCacheMaxAge,
               };
          } catch {
               return null;
          }
     }

     private getErrorMessage(error: unknown): string {
          return error instanceof Error ? error.message : String(error);
     }
}
