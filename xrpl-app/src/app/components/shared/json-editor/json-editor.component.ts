import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter, ElementRef, ViewChild, signal, AfterViewInit, OnDestroy, SimpleChanges, OnChanges, inject } from '@angular/core';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, ViewUpdate } from '@codemirror/view';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';
import { json, jsonParseLinter } from '@codemirror/lang-json';
import { vscodeDark, vscodeLight } from '@uiw/codemirror-theme-vscode';
import { linter, lintGutter } from '@codemirror/lint';
import { basicSetup } from 'codemirror';
import { NgIcon } from '@ng-icons/core';
import { ThemeService } from '../../../services/utils/theme/theme.service';
import { Subscription } from 'rxjs';

@Component({
     selector: 'app-json-editor',
     imports: [NgIcon],
     templateUrl: './json-editor.component.html',
     styleUrl: './json-editor.component.css',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JsonEditorComponent implements AfterViewInit, OnDestroy, OnChanges {
     private readonly themeService = inject(ThemeService);
     private themeSubscription?: Subscription;
     @Input() value = '';
     @Output() valueChange = new EventEmitter<string>();

     @ViewChild('editor') editorRef!: ElementRef;

     private view!: EditorView;
     private readonly themeConf = new Compartment();

     jsonError = signal<string>('');

     ngOnChanges(changes: SimpleChanges) {
          if (!this.view) return; // not yet initialized
          if (changes['value']) {
               const newValue = changes['value'].currentValue ?? '';
               const current = this.view.state.doc.toString();
               if (newValue !== current) {
                    this.view.dispatch({
                         changes: { from: 0, to: current.length, insert: newValue },
                    });
                    this.validateJson(newValue);
               }
          }
     }

     ngAfterViewInit() {
          setTimeout(() => {
               this.view = new EditorView({
                    state: EditorState.create({
                         doc: this.value,
                         extensions: [
                              basicSetup,
                              this.themeConf.of(this.themeService.isDark ? vscodeDark : vscodeLight),
                              json(),
                              lintGutter(), // Shows markers in the left gutter
                              linter(jsonParseLinter()), // Basic JSON syntax linting
                              lineNumbers(),
                              keymap.of([...defaultKeymap, indentWithTab]),
                              // this.languageConf.of([]),
                              // This removes extra bottom padding and makes content fill the height
                              EditorView.theme({
                                   '&': {
                                        height: '100%',
                                   },
                                   '.cm-scroller': {
                                        overflow: 'auto',
                                   },
                                   '.cm-content': {
                                        minHeight: '100%',
                                        paddingBottom: '50px', // Small buffer so cursor isn't at very bottom
                                   },
                              }),

                              EditorView.updateListener.of((update: ViewUpdate) => {
                                   if (update.docChanged) {
                                        const newValue = update.state.doc.toString();
                                        this.valueChange.emit(newValue);
                                        this.validateJson(newValue);
                                   }
                              }),
                         ],
                    }),
                    parent: this.editorRef.nativeElement,
               });

               this.themeSubscription = this.themeService.darkMode$.subscribe(isDark => {
                    if (!this.view) return;
                    this.view.dispatch({
                         effects: this.themeConf.reconfigure(isDark ? vscodeDark : vscodeLight),
                    });
               });
          }, 0);
     }

     private validateJson(content: string) {
          if (!content.trim()) {
               this.jsonError.set('');
               return;
          }

          try {
               JSON.parse(content);
               this.jsonError.set(''); // Valid
          } catch (e: any) {
               this.jsonError.set(e.message || 'Invalid JSON');
          }
     }

     // Public method for the Format button
     format() {
          const current = this.view.state.doc.toString();
          if (!current.trim()) return;

          try {
               const obj = JSON.parse(current);
               const formatted = JSON.stringify(obj, null, 2);
               this.view.dispatch({
                    changes: { from: 0, to: current.length, insert: formatted },
               });
               this.jsonError.set('');
          } catch (error: any) {
               console.error(`Error formatting JSON ${error.message}`);
               this.jsonError.set('Invalid JSON – cannot format');
          }
     }

     ngOnDestroy() {
          this.themeSubscription?.unsubscribe();
          if (this.view) {
               this.view.destroy();
          }
     }
}
