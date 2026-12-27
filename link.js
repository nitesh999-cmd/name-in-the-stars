/* A card travels inside its own link, after the #. Browsers never send that part to a server,
   so whoever hosts the page can't see the names. Anyone who has the link can read them. */
(() => {
  const LIMITS = { name: 28, from: 28, wish: 120, greet: 28 };
  // Characters nobody can see, and ones that flip the direction of the text around them.
  const HIDDEN = /[\u00ad\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/g;
  const tidy = (s, max) =>
    [
      ...String(s ?? '')
        .replace(HIDDEN, '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    ]
      .slice(0, max)
      .join('');

  // A name needs at least one letter, number or picture, or there is nothing to draw in the sky.
  const named = (s) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(tidy(s, LIMITS.name));

  function pack(card) {
    const list = [
      1,
      tidy(card.name, LIMITS.name),
      tidy(card.from, LIMITS.from),
      card.occ || 'newyear',
      card.place || 'australia',
      tidy(card.wish, LIMITS.wish),
      tidy(card.greet, LIMITS.greet),
    ];
    while (!list.at(-1)) list.pop();
    const bytes = new TextEncoder().encode(JSON.stringify(list));
    return btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  function unpack(text) {
    try {
      const bytes = Uint8Array.from(atob(text.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const list = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(list) || list[0] !== 1) return null;
      if (!named(list[1])) return null;
      return {
        name: tidy(list[1], LIMITS.name),
        from: tidy(list[2], LIMITS.from),
        occ: String(list[3]),
        place: String(list[4]),
        wish: tidy(list[5], LIMITS.wish),
        greet: tidy(list[6], LIMITS.greet),
      };
    } catch {
      return null;
    }
  }

  globalThis.CardLink = { pack, unpack, tidy, named, LIMITS };
})();
