import { Component, ElementRef, HostListener, computed, effect, inject, input, signal } from '@angular/core';
import { Expr, MascotService } from '../core/mascot.service';
import { StoreService } from '../core/store.service';
import { SoundService } from '../core/sound.service';
import { Offline } from '../core/offline';
import { Slot } from '../core/models';

let UID = 0;
type Mouth = 'smile' | 'open' | 'o' | 'frown' | 'smirk' | 'flat' | 'wobble' | 'grin';

/**
 * Fahlawy v3 — original cartoon genie-bot in pure SVG.
 * 13 expressions, wardrobe layers (head / face / neck / body / hand), syllable bounce while "talking",
 * eyes follow the finger/mouse, blinks, idle float. `static` renders a still frame (for share cards).
 */
@Component({
  selector: 'app-mascot',
  template: `
  <div class="m-wrap" [style.width.px]="size()" [class.jumping]="jumping()" [class.squash]="squash()"
       [class.static]="static()" [attr.data-expr]="expr()" (click)="poke()">
    @if (showBubble() && m.bubble() && !static()) {
      <div class="bubble" [class.corner]="bubbleSide() === 'corner'">{{ m.bubble() }}</div>
    }
    <svg viewBox="-10 -20 220 245" class="m-svg" role="img" aria-label="Fahlawy">
      <defs>
        <linearGradient [attr.id]="'b' + id" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffd84a"/><stop offset=".5" stop-color="#ff6fb5"/><stop offset="1" stop-color="#7c4dff"/>
        </linearGradient>
        <radialGradient [attr.id]="'s' + id" cx=".3" cy=".22" r=".55">
          <stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient [attr.id]="'c' + id" x1="0" x2="1"><stop offset="0" stop-color="#00e0ff"/><stop offset="1" stop-color="#00d084"/></linearGradient>
        <clipPath [attr.id]="'k' + id"><path [attr.d]="BODY"/></clipPath>
      </defs>

      <ellipse class="shadow" cx="100" cy="212" rx="52" ry="8" fill="rgba(0,0,0,.18)"/>

      <g class="float"><g class="dance">
        <!-- antenna -->
        @if (showAntenna()) {
          <g class="antenna">
            <line x1="100" y1="42" x2="100" y2="14" stroke="#7c4dff" stroke-width="5" stroke-linecap="round"/>
            <circle class="bulb" cx="100" cy="12" r="10" fill="#ffe600"/>
            <circle cx="96" cy="8" r="3" fill="#fff" opacity=".8"/>
          </g>
        }

        <!-- arms -->
        @if (armsUp()) {
          <g class="arm arm-l up"><path d="M38 128 Q12 108 14 80" stroke="#7c4dff" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="14" cy="76" r="11" fill="#ffd84a"/></g>
        } @else {
          <g class="arm arm-l"><path d="M36 140 Q14 150 10 170" stroke="#7c4dff" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="10" cy="174" r="11" fill="#ffd84a"/></g>
        }
        <g class="arm arm-r"><path d="M164 136 Q190 128 192 104" stroke="#7c4dff" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="192" cy="98" r="11" fill="#ffd84a"/></g>

        <!-- body -->
        <path [attr.d]="BODY" [attr.fill]="'url(#b' + id + ')'"/>
        <!-- body wardrobe (clipped to body) -->
        <g [attr.clip-path]="'url(#k' + id + ')'">
          @switch (eq().body) {
            @case ('redshirt') {
              <rect x="20" y="150" width="160" height="60" fill="#e3132c"/><rect x="20" y="150" width="160" height="6" fill="#fff" opacity=".9"/>
              <text x="100" y="186" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Arial">10</text>
            }
            @case ('whiteshirt') {
              <rect x="20" y="150" width="160" height="60" fill="#fafafa"/>
              <path d="M40 150 L100 184 L160 150 L160 160 L100 194 L40 160Z" fill="#d40f24"/>
            }
            @case ('galabeya') {
              <rect x="20" y="140" width="160" height="70" fill="#f3ead2"/>
              <path d="M84 140 L100 162 L116 140" fill="none" stroke="#c8a24a" stroke-width="4"/>
              <line x1="100" y1="162" x2="100" y2="200" stroke="#c8a24a" stroke-width="3" stroke-dasharray="4 4"/>
            }
          }
        </g>
        <path [attr.d]="BODY" [attr.fill]="'url(#s' + id + ')'"/>

        <!-- cheeks -->
        <ellipse cx="56" cy="138" rx="12" ry="7" fill="#ff2e63" [attr.opacity]="expr() === 'angry' || expr() === 'love' ? .75 : .42"/>
        <ellipse cx="144" cy="138" rx="12" ry="7" fill="#ff2e63" [attr.opacity]="expr() === 'angry' || expr() === 'love' ? .75 : .42"/>

        <!-- eyes -->
        <g class="eyes">
          @switch (eyes()) {
            @case ('heart') {
              <path class="beat" d="M62 98 l16 16 l16-16 a8 8 0 0 0-16-7 a8 8 0 0 0-16 7Z" fill="#ff2e63"/>
              <path class="beat" d="M106 98 l16 16 l16-16 a8 8 0 0 0-16-7 a8 8 0 0 0-16 7Z" fill="#ff2e63"/>
            }
            @case ('closedHappy') {
              <path d="M64 108 Q78 92 92 108" stroke="#2b1055" stroke-width="6" fill="none" stroke-linecap="round"/>
              <path d="M108 108 Q122 92 136 108" stroke="#2b1055" stroke-width="6" fill="none" stroke-linecap="round"/>
            }
            @case ('closedSad') {
              <path d="M64 100 Q78 112 92 104" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="M108 104 Q122 112 136 100" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/>
            }
            @case ('sleepy') {
              <path d="M64 106 Q78 114 92 106" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/>
              <path d="M108 106 Q122 114 136 106" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/>
            }
            @case ('wink') {
              <g class="eye"><ellipse cx="78" cy="104" rx="17" ry="20" fill="#fff"/>
                <circle [attr.cx]="78 + px()" [attr.cy]="106 + py()" r="9" fill="#2b1055"/><circle [attr.cx]="81 + px()" [attr.cy]="102 + py()" r="3" fill="#fff"/></g>
              <path d="M108 106 Q122 94 136 106" stroke="#2b1055" stroke-width="6" fill="none" stroke-linecap="round"/>
            }
            @case ('shocked') {
              <ellipse cx="78" cy="102" rx="19" ry="23" fill="#fff"/><circle cx="78" cy="102" r="5" fill="#2b1055"/>
              <ellipse cx="122" cy="102" rx="19" ry="23" fill="#fff"/><circle cx="122" cy="102" r="5" fill="#2b1055"/>
            }
            @default {
              <g class="eye"><ellipse cx="78" cy="104" rx="17" [attr.ry]="expr() === 'listening' ? 22 : 20" fill="#fff"/>
                <circle [attr.cx]="78 + px()" [attr.cy]="106 + py()" [attr.r]="pupil()" fill="#2b1055"/>
                <circle [attr.cx]="81 + px()" [attr.cy]="102 + py()" r="3" fill="#fff"/></g>
              <g class="eye"><ellipse cx="122" cy="104" rx="17" [attr.ry]="expr() === 'listening' ? 22 : 20" fill="#fff"/>
                <circle [attr.cx]="122 + px()" [attr.cy]="106 + py()" [attr.r]="pupil()" fill="#2b1055"/>
                <circle [attr.cx]="125 + px()" [attr.cy]="102 + py()" r="3" fill="#fff"/></g>
            }
          }
        </g>

        <!-- brows -->
        @if (expr() === 'thinking') {
          <path d="M62 80 Q78 72 92 80" stroke="#2b1055" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M108 74 Q122 68 138 76" stroke="#2b1055" stroke-width="4" fill="none" stroke-linecap="round"/>
        } @else if (expr() === 'angry') {
          <path d="M60 78 L92 90" stroke="#2b1055" stroke-width="6" stroke-linecap="round"/>
          <path d="M140 78 L108 90" stroke="#2b1055" stroke-width="6" stroke-linecap="round"/>
        } @else if (expr() === 'cry' || expr() === 'shocked') {
          <path d="M62 82 Q76 74 92 76" stroke="#2b1055" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M108 76 Q124 74 138 82" stroke="#2b1055" stroke-width="4" fill="none" stroke-linecap="round"/>
        }

        <!-- mouth -->
        <g class="mouth">
          @switch (mouth()) {
            @case ('open') { <path d="M80 140 Q100 180 120 140Z" fill="#2b1055"/><ellipse cx="100" cy="160" rx="10" ry="6" fill="#ff5f8f"/> }
            @case ('grin') { <path d="M74 138 Q100 186 126 138Z" fill="#2b1055"/><path d="M80 140 L120 140 L118 148 L82 148Z" fill="#fff"/><ellipse cx="100" cy="168" rx="11" ry="6" fill="#ff5f8f"/> }
            @case ('o') { <ellipse cx="100" cy="152" rx="9" ry="12" fill="#2b1055"/> }
            @case ('frown') { <path d="M84 158 Q100 142 116 158" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/> }
            @case ('smirk') { <path d="M84 150 Q104 162 120 142" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/> }
            @case ('flat') { <path d="M88 150 Q100 146 112 152" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/> }
            @case ('wobble') { <path d="M82 158 Q91 148 100 155 Q109 148 118 158" stroke="#2b1055" stroke-width="5" fill="none" stroke-linecap="round"/> }
            @default { <path d="M78 142 Q100 172 122 142 Q100 152 78 142Z" fill="#2b1055"/><path d="M90 156 Q100 164 110 156 Q100 152 90 156Z" fill="#ff5f8f"/> }
          }
        </g>

        <!-- face wardrobe -->
        @if (eq().face === 'sunglasses' || expr() === 'cool') {
          <g class="shades"><path d="M56 92 h44 v6 q-2 20 -22 20 q-20 0 -22 -20Z" fill="#111"/><path d="M100 92 h44 v6 q-2 20 -22 20 q-20 0 -22 -20Z" fill="#111"/>
            <rect x="54" y="90" width="92" height="6" rx="3" fill="#111"/><path d="M64 98 l12 0" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M108 98 l12 0" stroke="#fff" stroke-width="3" opacity=".6"/></g>
        } @else if (eq().face === 'nerd') {
          <g fill="none" stroke="#2b1055" stroke-width="5"><circle cx="78" cy="104" r="22"/><circle cx="122" cy="104" r="22"/><path d="M100 102 h0"/></g>
          <path d="M98 100 Q100 96 102 100" stroke="#2b1055" stroke-width="5" fill="none"/>
        }
        @if (eq().face === 'mustache') {
          <path d="M100 136 C88 128 70 132 66 144 C78 138 90 142 100 140 C110 142 122 138 134 144 C130 132 112 128 100 136Z" fill="#3b2212"/>
        }

        <!-- neck wardrobe -->
        @if (eq().neck === 'bowtie') {
          <g><path d="M100 176 L80 166 L80 188Z M100 176 L120 166 L120 188Z" fill="#ff2e63"/><circle cx="100" cy="176" r="6" fill="#c2185b"/></g>
        } @else if (eq().neck === 'scarf') {
          <path d="M44 166 Q100 190 156 166 L156 180 Q100 204 44 180Z" fill="#00b8d9"/>
          <path d="M128 182 L138 212 L122 214 L116 186Z" fill="#00b8d9"/>
          <path d="M56 172 L56 186 M76 178 L76 192 M96 181 L96 195 M116 180 L116 194 M136 175 L136 189" stroke="#fff" stroke-width="3" opacity=".6"/>
        }

        <!-- head wardrobe -->
        @switch (eq().head) {
          @case ('cap') {
            <path d="M52 66 Q100 26 148 66 Q100 54 52 66Z" [attr.fill]="'url(#c' + id + ')'"/>
            <path d="M140 62 Q170 60 176 72 Q150 72 138 68Z" fill="#00b8d9"/>
          }
          @case ('flower') {
            <g transform="translate(140 52)"><circle r="7" cx="0" cy="-9" fill="#fff"/><circle r="7" cx="9" cy="0" fill="#fff"/><circle r="7" cx="0" cy="9" fill="#fff"/><circle r="7" cx="-9" cy="0" fill="#fff"/><circle r="6" fill="#ffd84a"/></g>
          }
          @case ('headphones') {
            <path d="M34 108 Q30 30 100 30 Q170 30 166 108" fill="none" stroke="#2b1055" stroke-width="9" stroke-linecap="round"/>
            <rect x="22" y="94" width="22" height="38" rx="10" fill="#ff3cac"/><rect x="156" y="94" width="22" height="38" rx="10" fill="#ff3cac"/>
          }
          @case ('tarboosh') {
            <path d="M66 58 L74 14 L126 14 L134 58 Q100 66 66 58Z" fill="#c1121f"/>
            <ellipse cx="100" cy="14" rx="26" ry="5" fill="#a10e19"/>
            <path class="tassel" d="M100 12 Q118 14 124 40" stroke="#111" stroke-width="4" fill="none"/><circle cx="124" cy="42" r="4" fill="#111"/>
          }
          @case ('chef') {
            <rect x="66" y="36" width="68" height="24" rx="4" fill="#fff" stroke="#ddd"/>
            <circle cx="76" cy="26" r="16" fill="#fff"/><circle cx="100" cy="16" r="20" fill="#fff"/><circle cx="124" cy="26" r="16" fill="#fff"/>
          }
          @case ('crown') {
            <path d="M62 56 L66 18 L84 38 L100 10 L116 38 L134 18 L138 56Z" fill="#ffc400" stroke="#e09b00" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="100" cy="42" r="6" fill="#ff2e63"/><circle cx="78" cy="46" r="4" fill="#00d084"/><circle cx="122" cy="46" r="4" fill="#00b8d9"/>
          }
          @case ('party') {
            <path d="M74 52 L104 -6 L128 52Z" fill="#7c4dff"/><path d="M84 32 L118 32 M80 42 L124 42 M92 16 L112 16" stroke="#ffd84a" stroke-width="5"/>
            <circle cx="104" cy="-8" r="7" fill="#ff3cac"/>
          }
        }

        <!-- hand item (right hand) -->
        @switch (eq().hand) {
          @case ('fanous') {
            <g class="swing" transform="translate(192 110)">
              <path d="M0 -4 v10" stroke="#c8a24a" stroke-width="3"/>
              <path d="M-12 6 h24 l-4 10 h-16Z" fill="#c8a24a"/><path d="M-12 16 h24 l4 22 h-32Z" fill="#ffcf3f" opacity=".95"/>
              <path d="M-8 18 v18 M0 18 v18 M8 18 v18" stroke="#e85d04" stroke-width="2"/><path d="M-16 38 h32 l-6 8 h-20Z" fill="#c8a24a"/>
            </g>
          }
          @case ('balloon') {
            <g class="swing"><path d="M192 98 Q186 60 198 30" stroke="#999" stroke-width="2" fill="none"/><ellipse cx="200" cy="10" rx="18" ry="22" fill="#ff3cac"/><ellipse cx="194" cy="2" rx="5" ry="7" fill="#fff" opacity=".5"/></g>
          }
          @case ('coffee') {
            <g transform="translate(192 112)"><path d="M-12 -6 h24 l-3 26 h-18Z" fill="#fff" stroke="#ddd"/><rect x="-12" y="2" width="24" height="8" fill="#7c4dff"/>
              <path class="steam" d="M-4 -12 q4 -6 0 -12 M4 -12 q4 -6 0 -12" stroke="#bbb" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
          }
        }

        <!-- extras by expression -->
        @switch (expr()) {
          @case ('excited') { <g class="sparkles"><g><path transform="translate(40 72) scale(1)" d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z" fill="#ffd84a"/></g><g><path transform="translate(160 64) scale(1.2)" d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z" fill="#ffd84a"/></g><g><path transform="translate(172 90) scale(0.6)" d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z" fill="#ffd84a"/></g></g> }
          @case ('love') { <g class="hearts"><g><path transform="translate(160 52) scale(1.1)" d="M0 6 C-12 -3 -9 -14 0 -8 C9 -14 12 -3 0 6Z" fill="#ff2e63"/></g><g><path transform="translate(36 66) scale(0.8)" d="M0 6 C-12 -3 -9 -14 0 -8 C9 -14 12 -3 0 6Z" fill="#ff7ac6"/></g></g> }
          @case ('cry') {
            <path class="tear" d="M70 118 q-6 30 4 50" stroke="#4fc3f7" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>
            <path class="tear" d="M130 118 q6 30 -4 50" stroke="#4fc3f7" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>
          }
          @case ('laugh') { <path class="tear" d="M58 110 q-8 6 -6 14" stroke="#4fc3f7" stroke-width="5" fill="none" stroke-linecap="round"/><path class="tear" d="M142 110 q8 6 6 14" stroke="#4fc3f7" stroke-width="5" fill="none" stroke-linecap="round"/> }
          @case ('shocked') { <path class="sweat" d="M150 70 q8 12 0 18 q-8 -6 0 -18Z" fill="#4fc3f7"/> }
          @case ('sleepy') { <g class="zzz"><text x="140" y="50" font-size="18" font-weight="900" fill="#7c4dff">Z</text><text x="156" y="32" font-size="14" font-weight="900" fill="#7c4dff">z</text></g> }
          @case ('dance') { <g class="notes"><g><g transform="translate(18 62) scale(1)" fill="#7c4dff"><ellipse cx="0" cy="0" rx="6" ry="4.5" transform="rotate(-20)"/><rect x="4" y="-20" width="2.6" height="20"/><path d="M6.6 -20 q9 3 7 12" stroke="#7c4dff" stroke-width="2.6" fill="none"/></g></g><g><g transform="translate(168 48) scale(0.85)" fill="#7c4dff"><ellipse cx="0" cy="0" rx="6" ry="4.5" transform="rotate(-20)"/><rect x="4" y="-20" width="2.6" height="20"/><path d="M6.6 -20 q9 3 7 12" stroke="#7c4dff" stroke-width="2.6" fill="none"/></g></g></g> }
          @case ('angry') { <g class="steam2"><path transform="translate(34 52)" d="M-9 -3 Q-3 -3 -3 -9 M3 -9 Q3 -3 9 -3 M9 3 Q3 3 3 9 M-3 9 Q-3 3 -9 3" stroke="#ff2e63" stroke-width="3.5" fill="none" stroke-linecap="round"/></g> }
          @case ('thinking') { <g class="dots"><circle cx="160" cy="44" r="5"/><circle cx="174" cy="30" r="7"/><circle cx="190" cy="12" r="9"/></g> }
          @case ('listening') {
            <g class="waves"><path d="M14 60 Q4 76 14 92"/><path d="M2 52 Q-10 76 2 100"/><path d="M186 60 Q196 76 186 92"/><path d="M198 52 Q210 76 198 100"/></g>
          }
        }
      </g></g>
    </svg>
  </div>
  `,
  styles: `
    :host { display: inline-block; }
    .m-wrap { position: relative; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
    .m-svg { width: 100%; height: auto; overflow: visible; display: block; filter: drop-shadow(0 10px 18px rgba(124,77,255,.35)); }
    .shadow { animation: shadow 3s ease-in-out infinite; transform-origin: 100px 212px; transform-box: view-box; }
    .float { animation: float 3s ease-in-out infinite; transform-origin: 100px 200px; transform-box: view-box; }
    .dance { transform-origin: 100px 200px; transform-box: view-box; }
    .jumping .float { animation: jump .6s cubic-bezier(.3,1.6,.5,1), float 3s ease-in-out .6s infinite; }
    .squash .dance { animation: squash .14s ease-out; }
    .eye { animation: blink 4.5s infinite; transform-box: fill-box; transform-origin: center; }
    .arm-l { animation: waveL 2.4s ease-in-out infinite; transform-origin: 36px 140px; transform-box: view-box; }
    .arm-l.up { animation: wiggleArm .5s ease-in-out infinite alternate; transform-origin: 38px 128px; }
    .arm-r { animation: waveR 1.2s ease-in-out infinite; transform-origin: 164px 136px; transform-box: view-box; }
    .bulb { animation: glow 1.6s ease-in-out infinite; }
    .antenna { animation: wobble 2s ease-in-out infinite; transform-origin: 100px 42px; transform-box: view-box; }
    .tassel { animation: wobble 1.4s ease-in-out infinite; transform-origin: 100px 12px; transform-box: view-box; }
    .swing { animation: wobble 2.2s ease-in-out infinite; transform-origin: 192px 98px; transform-box: view-box; }
    .steam { animation: rise 1.8s ease-in-out infinite; }
    .beat { animation: heart .7s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .tear { stroke-dasharray: 60; animation: tear 1.1s linear infinite; }
    .sweat { animation: drip 1.4s ease-in infinite; }
    .zzz text { animation: rise 2s ease-in-out infinite; } .zzz text:nth-child(2) { animation-delay: .6s }
    .notes > *, .hearts > *, .sparkles > * { animation: rise 1.6s ease-in-out infinite; transform-box: fill-box; } .notes > :nth-child(2), .hearts > :nth-child(2), .sparkles > :nth-child(2) { animation-delay: .5s } .sparkles > :nth-child(3) { animation-delay: .9s }
    .dots circle { fill: #b3a3d9; animation: glow 1.2s infinite; }
    .dots circle:nth-child(2) { animation-delay: .2s } .dots circle:nth-child(3) { animation-delay: .4s }
    .waves path { fill: none; stroke: #00e0ff; stroke-width: 4; stroke-linecap: round; animation: glow .8s ease-in-out infinite; }
    [data-expr='dance'] .dance { animation: sway .5s ease-in-out infinite alternate; }
    [data-expr='laugh'] .dance { animation: shake .18s linear infinite; }
    [data-expr='angry'] .dance { animation: shake .12s linear infinite; }
    [data-expr='shocked'] .float { animation: jump .5s cubic-bezier(.3,1.6,.5,1); }
    [data-expr='sleepy'] .float { animation-duration: 5s; }
    .static * { animation: none !important; }
    .m-wrap:hover .float { animation-duration: 1.4s; }

    .bubble {
      position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
      margin-bottom: 6px; min-width: 170px; max-width: min(300px, 78vw); width: max-content;
      background: var(--card); color: var(--text); padding: 11px 15px; border-radius: 20px;
      font-weight: 700; line-height: 1.6; box-shadow: 0 10px 30px rgba(0,0,0,.18);
      border: 3px solid transparent;
      background-image: linear-gradient(var(--card), var(--card)), linear-gradient(135deg,#ffd84a,#ff3cac,#7c4dff);
      background-origin: border-box; background-clip: padding-box, border-box;
      animation: pop .35s cubic-bezier(.3,1.6,.5,1); white-space: pre-wrap; z-index: 5; font-size: .93rem; text-align: start;
    }
    .bubble::after { content: ''; position: absolute; top: 100%; left: 50%; border: 10px solid transparent; border-top-color: #ff3cac; transform: translateX(-50%); }
    .bubble.corner { left: auto; inset-inline-end: 0; transform: none; animation-name: popc; }
    .bubble.corner::after { left: auto; inset-inline-end: 26px; transform: none; }

    @keyframes float { 0%,100% { transform: translateY(0) rotate(-2deg) } 50% { transform: translateY(-9px) rotate(2deg) } }
    @keyframes shadow { 0%,100% { transform: scaleX(1) } 50% { transform: scaleX(.8); opacity: .6 } }
    @keyframes jump { 0% { transform: translateY(0) } 30% { transform: translateY(6px) scale(1.08,.92) } 60% { transform: translateY(-34px) scale(.94,1.08) } 100% { transform: translateY(0) } }
    @keyframes squash { 50% { transform: scale(1.04,.96) } }
    @keyframes blink { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }
    @keyframes waveR { 0%,100% { transform: rotate(0) } 50% { transform: rotate(-22deg) } }
    @keyframes waveL { 0%,100% { transform: rotate(0) } 50% { transform: rotate(10deg) } }
    @keyframes wiggleArm { from { transform: rotate(-10deg) } to { transform: rotate(14deg) } }
    @keyframes glow { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
    @keyframes wobble { 0%,100% { transform: rotate(-8deg) } 50% { transform: rotate(8deg) } }
    @keyframes sway { from { transform: rotate(-9deg) translateX(-6px) } to { transform: rotate(9deg) translateX(6px) } }
    @keyframes shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-3px) rotate(-1deg) } 75% { transform: translateX(3px) rotate(1deg) } }
    @keyframes heart { 50% { transform: scale(1.18) } }
    @keyframes tear { from { stroke-dashoffset: 60 } to { stroke-dashoffset: -60 } }
    @keyframes drip { 0% { transform: translateY(0); opacity: 1 } 100% { transform: translateY(22px); opacity: 0 } }
    @keyframes rise { 0% { transform: translateY(4px); opacity: 0 } 40% { opacity: 1 } 100% { transform: translateY(-14px); opacity: 0 } }
    @keyframes pop { from { opacity: 0; transform: translateX(-50%) scale(.6) } }
    @keyframes popc { from { opacity: 0; transform: scale(.6) } }
  `,
})
export class MascotComponent {
  readonly m = inject(MascotService);
  private store = inject(StoreService);
  private sound = inject(SoundService);
  private el = inject(ElementRef<HTMLElement>);

  readonly size = input(120);
  readonly showBubble = input(true);
  readonly bubbleSide = input<'center' | 'corner'>('center');
  /** force an expression (otherwise follows MascotService) */
  readonly exprIn = input<Expr | ''>('', { alias: 'expr' });
  /** force an outfit (otherwise the equipped one) */
  readonly outfit = input<Partial<Record<Slot, string>> | null>(null);
  readonly static = input(false);
  readonly interactive = input(true);

  readonly id = `fm${++UID}`;
  readonly BODY = 'M100 40 C160 40 172 90 170 130 C168 178 140 198 100 198 C60 198 32 178 30 130 C28 90 40 40 100 40Z';
  readonly px = signal(0);
  readonly py = signal(0);
  readonly jumping = signal(false);
  readonly squash = signal(false);

  readonly expr = computed<Expr>(() => this.exprIn() || this.m.mood());
  readonly eq = computed(() => ({ ...this.store.gamify().equipped, ...(this.outfit() ?? {}) }));
  readonly showAntenna = computed(() => !['tarboosh', 'chef', 'crown', 'party', 'headphones'].includes(this.eq().head));
  readonly armsUp = computed(() => ['dance', 'excited', 'laugh'].includes(this.expr()));
  readonly pupil = computed(() => (this.expr() === 'listening' ? 10 : this.expr() === 'angry' ? 7 : 9));

  readonly eyes = computed(() => {
    switch (this.expr()) {
      case 'love': return 'heart';
      case 'laugh': case 'dance': return 'closedHappy';
      case 'cry': return 'closedSad';
      case 'sleepy': return 'sleepy';
      case 'wink': return 'wink';
      case 'shocked': return 'shocked';
      default: return 'open';
    }
  });

  readonly mouth = computed<Mouth>(() => {
    const e = this.expr();
    const talking = this.m.talking() && !this.static() && !this.exprIn();
    const fixed: Partial<Record<Expr, Mouth>> = {
      laugh: 'grin', shocked: 'o', cry: 'wobble', sleepy: 'o', angry: 'frown', thinking: 'flat', cool: 'smirk', wink: 'smirk',
    };
    if (fixed[e] && !(talking && (e === 'wink' || e === 'cool'))) return fixed[e]!;
    if (talking) return this.m.beat() % 2 ? 'open' : 'smile'; // cartoon "talk": two clean shapes
    return e === 'excited' || e === 'dance' ? 'open' : 'smile';
  });

  constructor() {
    effect(() => {
      if (this.m.jump() === 0 || this.static()) return;
      this.jumping.set(false);
      requestAnimationFrame(() => this.jumping.set(true));
      setTimeout(() => this.jumping.set(false), 650);
    });
    effect(() => {
      if (this.m.beat() === 0 || this.static()) return;
      this.squash.set(true);
      setTimeout(() => this.squash.set(false), 140);
    });
  }

  @HostListener('window:pointermove', ['$event'])
  look(e: PointerEvent) {
    if (this.static()) return;
    if (this.expr() === 'thinking') { this.px.set(3); this.py.set(-6); return; }
    const r = this.el.nativeElement.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 300) * 6;
    this.px.set((dx / d) * k);
    this.py.set((dy / d) * k);
  }

  private pokes = 0;
  poke() {
    if (!this.interactive() || this.static()) return;
    this.sound.pop();
    const lang = this.store.lang();
    this.pokes++;
    // poke him too much and he gets annoyed 😤
    if (this.pokes % 7 === 0) {
      this.m.say(lang === 'ar' ? 'خلاص بقى! إنت بتزغزغني 😤😂' : 'Okay stop! That tickles 😤😂', 'angry');
      return;
    }
    const exprs: Expr[] = ['laugh', 'wink', 'excited', 'love', 'dance', 'cool'];
    this.m.say(Offline.tip(lang), exprs[Math.floor(Math.random() * exprs.length)]);
  }
}
