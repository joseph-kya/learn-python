// Inline icons (1.75px strokes, currentColor). Every icon sits next to a text label or has aria-hidden.
const s = (body: string, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  check: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  cross: s('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  chevron: s('<path d="M9.5 6l6 6-6 6"/>', 16),
  back: s('<path d="M14.5 6l-6 6 6 6"/>'),
  prev: s('<path d="M14.5 6l-6 6 6 6"/>'),
  next: s('<path d="M9.5 6l6 6-6 6"/>'),
  play: s('<path d="M8 5.5v13l10.5-6.5z"/>', 16),
  stop: s('<rect x="7" y="7" width="10" height="10" rx="1.5"/>', 16),
  gear: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 20),
  // status: todo / tried / solved
  todo: `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="var(--hairline-strong)" stroke-width="2"/></svg>`,
  tried: `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 3"/></svg>`,
  solved: `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="var(--pass)"/><path d="M6.2 10.3l2.6 2.6 5-5.3" fill="none" stroke="var(--surface)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  logo: `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="6" fill="currentColor"/><path d="M7.5 9l3 3-3 3M12.5 15.5h4" fill="none" stroke="var(--logo-glyph, var(--canvas))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
