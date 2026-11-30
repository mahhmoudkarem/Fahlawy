import { Pipe, PipeTransform } from '@angular/core';
import { stripEmoji } from '../core/icons';

/** Removes emojis from text shown in the UI (labels, chips, AI titles). */
@Pipe({ name: 'noEmoji' })
export class NoEmojiPipe implements PipeTransform {
  transform(v: string | null | undefined): string { return v ? stripEmoji(v) : ''; }
}
