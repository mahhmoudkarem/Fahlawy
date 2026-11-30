const COLORS = ['#ffcf3f', '#ff3cac', '#7c4dff', '#00e0ff', '#00d084', '#ff6b00'];
const SHAPES = ['🎉', '✨', '⭐', '💥', '🔥', ''];

/** Lightweight confetti burst, no dependencies */
export function confetti(x = window.innerWidth / 2, y = window.innerHeight / 2, count = 36) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const emoji = Math.random() < 0.25 ? SHAPES[Math.floor(Math.random() * SHAPES.length)] : '';
    p.className = 'confetti';
    p.textContent = emoji;
    if (!emoji) p.style.background = COLORS[i % COLORS.length];
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 220;
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(angle) * dist - 120 + 'px');
    p.style.setProperty('--rot', Math.random() * 720 - 360 + 'deg');
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1300);
  }
}
