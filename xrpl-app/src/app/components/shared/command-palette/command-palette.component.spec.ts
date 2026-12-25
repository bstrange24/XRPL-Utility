import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { CommandPaletteComponent } from './command-palette.component';

describe('CommandPaletteComponent', () => {
     let fixture: ComponentFixture<CommandPaletteComponent>;
     let component: CommandPaletteComponent;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [CommandPaletteComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(CommandPaletteComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('focuses the search input when opened', () => {
          const input = fixture.debugElement.query(By.css('#command-palette-input')).nativeElement as HTMLInputElement;
          expect(document.activeElement).toBe(input);
     });

     it('filters routes by page name, path, category, and keywords', () => {
          component.query.set('loan');
          fixture.detectChanges();

          expect(component.results().map(route => route.path)).toEqual(['/loan-broker', '/loan']);

          component.query.set('protocol');
          fixture.detectChanges();

          expect(component.results().map(route => route.path)).toEqual(['/amendments']);
     });

     it('moves the active selection with arrow keys and emits the selected route', () => {
          spyOn(component.selected, 'emit');
          component.query.set('loan');
          fixture.detectChanges();

          const dialog = fixture.debugElement.query(By.css('.command-palette'));
          dialog.triggerEventHandler('keydown', new KeyboardEvent('keydown', { key: 'ArrowDown' }));
          dialog.triggerEventHandler('keydown', new KeyboardEvent('keydown', { key: 'Enter' }));

          expect(component.selected.emit).toHaveBeenCalledWith('/loan');
     });

     it('closes on Escape and backdrop click', () => {
          spyOn(component.closed, 'emit');
          const dialog = fixture.debugElement.query(By.css('.command-palette'));
          component.query.set('no matching route');
          fixture.detectChanges();
          dialog.triggerEventHandler('keydown', new KeyboardEvent('keydown', { key: 'Escape' }));

          fixture.debugElement.query(By.css('.command-palette-backdrop')).triggerEventHandler('click', null);

          expect(component.closed.emit).toHaveBeenCalledTimes(2);
     });
});
