// The detection ladder explained where you can see it: the four moods of the house, what each one
// means and what to do about it, with the house's mood right now lit. Suspicion fills while a guard
// sees you and drains while he cannot, so every step below the alarm is a chance to recover.

import { FONT_SANS, FONT_SERIF } from '../render/housePainter.js';
import { ALERT_NAMES } from '../guards/suspicionAndAlarm.js';

const MOODS = [
  { color: '#4fd1a5', line: 'nobody suspects you' },
  { color: '#ffd15a', line: 'near miss: guards wary' },
  { color: '#ff9a2e', line: 'hunting where he lost you' },
  { color: '#ff4438', line: 'all come running' },
];

export const ALERT_LADDER_HEIGHT = 168;

export function paintAlertLadder(ctx, x, y, w, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8c46a';
  ctx.font = `800 15px ${FONT_SERIF}`;
  ctx.fillText('WHEN THEY SEE YOU', x, y + 10);
  let row = y + 34;
  MOODS.forEach((mood, i) => {
    const lit = state.alert === i;
    if (lit) {
      ctx.fillStyle = 'rgba(255,240,210,0.1)';
      ctx.beginPath();
      ctx.roundRect(x - 4, row - 12, w + 8, 24, 6);
      ctx.fill();
    }
    ctx.fillStyle = mood.color;
    ctx.beginPath();
    ctx.arc(x + 6, row, lit ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `900 12px ${FONT_SANS}`;
    ctx.fillStyle = lit ? mood.color : '#e9d9b8';
    ctx.fillText(ALERT_NAMES[i], x + 18, row);
    const nameW = ctx.measureText(ALERT_NAMES[i]).width;
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.fillStyle = lit ? '#fff4dc' : '#b8a684';
    let line = mood.line;
    const lx = Math.max(x + 18 + nameW + 8, x + 100);
    while (ctx.measureText(line).width > x + w - lx && line.includes(' ')) line = line.slice(0, line.lastIndexOf(' '));
    ctx.fillText(line, lx, row);
    row += 26;
  });
  ctx.fillStyle = '#cdb994';
  ctx.font = `italic 600 11px ${FONT_SANS}`;
  ctx.fillText('Suspicion fills while he sees you and', x, row + 2);
  ctx.fillText('drains when he cannot: break his sight.', x, row + 17);
  return ALERT_LADDER_HEIGHT;
}
