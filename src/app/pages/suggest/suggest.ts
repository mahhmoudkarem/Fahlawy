import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { I18n } from '../../core/i18n';
import { AiService } from '../../core/ai.service';
import { MascotService } from '../../core/mascot.service';
import { CATEGORIES, Suggestion } from '../../core/models';
import { SuggestionListComponent } from '../../shared/suggestion-list.component';
import { NoEmojiPipe } from '../../shared/no-emoji.pipe';

@Component({
  selector: 'app-suggest',
  imports: [FormsModule, SuggestionListComponent, NoEmojiPipe],
  template: `
  <h1 class="page-title"><i class="fa-solid fa-lightbulb"></i> {{ i18n.t('suggest') }}</h1>
  <p class="muted">{{ i18n.t('pickCat') }}</p>
  <div class="cat-grid">
    @for (c of cats; track c.id) {
      <button class="cat" [class.on]="cat() === c.id" [style.--c]="c.color" (click)="pick(c.id)">
        <span class="cat-emoji"><i [class]="'fa-solid fa-' + c.icon"></i></span>{{ i18n.isAr() ? c.ar : c.en }}
      </button>
    }
  </div>

  <div class="card extra">
    <input class="input" [(ngModel)]="extra" [placeholder]="i18n.t('extra')" (keyup.enter)="go()" />
    <button class="btn" (click)="go()" [disabled]="ai.busy() || !cat()">
      <i class="fa-solid fa-dice"></i> {{ ai.busy() ? i18n.t('thinking') : i18n.t('generate') }}
    </button>
  </div>

  @if (ai.busy()) { <div class="loader"><span></span><span></span><span></span></div> }
  <app-suggestion-list [items]="items()" />
  @if (joke()) { <p class="card joke-line"><i class="fa-solid fa-face-laugh-squint"></i> {{ joke() | noEmoji }}</p> }
  `,
})
export class SuggestPage implements OnInit {
  readonly i18n = inject(I18n);
  readonly ai = inject(AiService);
  private mascot = inject(MascotService);
  private route = inject(ActivatedRoute);
  readonly cats = CATEGORIES;
  readonly cat = signal('');
  readonly items = signal<Suggestion[]>([]);
  readonly joke = signal('');
  extra = '';

  ngOnInit() {
    const c = this.route.snapshot.queryParamMap.get('c');
    if (c) this.pick(c);
  }

  pick(id: string) {
    this.cat.set(id);
    this.go();
  }

  async go() {
    if (!this.cat()) return;
    this.mascot.say(this.i18n.t('thinking'), 'thinking', false);
    const pack = await this.ai.suggestions(this.cat(), this.extra, 5);
    this.items.set(pack.items);
    this.joke.set(pack.joke ?? '');
    this.mascot.say(pack.items[0] ? `${pack.items[0].title}! ${pack.items[0].why}` : '', 'excited');
  }
}
