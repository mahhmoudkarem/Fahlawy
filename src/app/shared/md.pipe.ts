import { Pipe, PipeTransform } from '@angular/core';
import { stripEmoji } from '../core/icons';

/** Tiny, safe markdown: escapes HTML first, then **bold**, *italic*, bullet lists and line breaks. */
@Pipe({ name: 'md' })
export class MdPipe implements PipeTransform {
  transform(text: string | null | undefined): string {
    if (!text) return '';
    const esc = text.split('\n').map(l => stripEmoji(l)).join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lines = esc.split('\n');
    let html = '';
    let inList = false;
    for (const raw of lines) {
      const line = raw
        .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
        .replace(/(^|\s)\*(\S.+?)\*(?=\s|$)/g, '$1<i>$2</i>')
        .replace(/^#{1,6}\s*(.+)$/, '<b class="md-h">$1</b>');
      const bullet = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/.exec(line);
      if (bullet) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${bullet[1]}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += line.trim() ? `<p>${line}</p>` : '';
      }
    }
    if (inList) html += '</ul>';
    return html;
  }
}
