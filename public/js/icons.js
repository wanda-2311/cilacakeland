/* Ikon SVG Vektor Minimalis Seragam (Anti-Emoji) */

export function icon(name, size) {
  var s = size || 18;
  var paths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    cake: '<path d="M4 14h16v6H4zM6 14v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3M12 9V6"/><path d="M12 4c1 0 1.5.8 1.5 1.5S12.8 7 12 7s-1.5-.8-1.5-1.5S11 4 12 4Z"/>',
    leaf: '<path d="M19 5c-7 0-12 4-13 11 4 1 11-1 13-11Z"/><path d="M6 16c2-2 5-4 8-5"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    heart: '<path d="M12 20s-7-4.5-9-8.8C1.5 7.9 4 5 7.3 5c1.9 0 3.5 1 4.7 2.5C13.2 6 14.8 5 16.7 5 20 5 22.5 7.9 21 11.2 19 15.5 12 20 12 20Z"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5Z"/>',
    quote: '<path fill="currentColor" stroke="none" d="M10 8H5.5A1.5 1.5 0 0 0 4 9.5v4A1.5 1.5 0 0 0 5.5 15H8v2a2 2 0 0 1-2 2H5v2h1a4 4 0 0 0 4-4V8Zm10 0h-4.5A1.5 1.5 0 0 0 14 9.5v4a1.5 1.5 0 0 0 1.5 1.5H18v2a2 2 0 0 1-2 2h-1v2h1a4 4 0 0 0 4-4V8Z"/>',
    whatsapp: '<path d="M20 11.5A8.5 8.5 0 0 1 7.4 19L4 20l1-3.3A8.5 8.5 0 1 1 20 11.5Z"/><path d="M9.5 9.2c.2-.4.5-.4.8-.4h.6c.2 0 .4.2.5.5l.6 1.5c.1.3 0 .5-.2.7l-.5.5c.5 1 1.3 1.8 2.3 2.3l.5-.5c.2-.2.4-.3.7-.2l1.5.6c.3.1.5.3.5.5v.6c0 .3 0 .6-.4.8-.6.3-1.8.4-3.4-.3-1.9-.9-3.6-2.6-4.5-4.5-.7-1.6-.6-2.8-.3-3.4Z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    printer: '<path d="M6 9V4h12v5M6 17H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="6"/>',
    receipt: '<path d="M5 3h14v18l-2.5-1.8L14 21l-2-1.8L10 21l-2.5-1.8L5 21V3Z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M4 19h16"/>',
    store: '<path d="M3 9l2-5h14l2 5M4 9v10h16V9M9 19v-6h6v6"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 19v2"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    refresh: '<path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    sparkles: '<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'
  };

  var body = paths[name] || '';
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
}
