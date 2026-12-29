/* All data is local to this prototype. The artwork keys are the original file names. */
const CircleCatalog = (() => {
  'use strict';

  const looks = {
    a: {
      name: 'Cadence', icon: 'bubbles',
      copy: 'Familiar bubbles, compact covers and a vinyl tapback for picks you have on repeat.'
    },
    b: {
      name: 'Afterglow', icon: 'record',
      copy: 'The latest cover colors the conversation. Each pick gets its own sleeve and lighting.'
    },
    c: {
      name: 'Margins', icon: 'editorial',
      copy: 'Liner notes for a group chat, with numbered picks and replies in the margins.'
    }
  };

  const scenes = {
    circle: ['Circle', 'Start on Overview', 'circle'],
    chat: ['Conversation', 'Open full screen', 'bubbles'],
    reactions: ['Reactions', 'Hold or double-tap', 'heart'],
    reply: ['Reply', 'Swipe a message', 'reply'],
    library: ['Library', 'Share a pick', 'library'],
    typing: ['Typing', 'See who’s writing', 'typing']
  };

  const people = {
    mira: { name: 'Mira', initial: 'M', colors: ['#edc4ff', '#ae90ed'], track: 'All I Need', progress: 50 },
    theo: { name: 'Theo', initial: 'T', colors: ['#b1e2fc', '#76a5ed'], track: 'Jigsaw Falling Into Place', progress: 90 },
    june: { name: 'June', initial: 'J', colors: ['#b7f5da', '#5bc8ad'], track: 'Videotape', progress: 100 },
    you: { name: 'You', initial: 'Y', colors: ['#ffce9b', '#ef8158'], track: 'Weird Fishes / Arpeggi', progress: 40 }
  };

  const types = {
    music: ['Album', 'Music', 'record'],
    film: ['Film', 'Film', 'film'],
    game: ['Game', 'Games', 'game'],
    tv: ['TV', 'TV', 'tv'],
    book: ['Book', 'Books', 'book']
  };

  const library = [
    ['in-rainbows', 'In Rainbows', 'Radiohead', 'music', 2007],
    ['imaginal-disk', 'Imaginal Disk', 'Magdalena Bay', 'music', 2024],
    ['donuts', 'Donuts', 'J Dilla', 'music', 2006],
    ['chungking-express', 'Chungking Express', 'Wong Kar-wai', 'film', 1994],
    ['portrait-lady-on-fire', 'Portrait of a Lady on Fire', 'Céline Sciamma', 'film', 2019],
    ['mulholland-dr', 'Mulholland Dr.', 'David Lynch', 'film', 2001],
    ['disco-elysium', 'Disco Elysium', 'ZA/UM', 'game', 2019],
    ['hades', 'Hades', 'Supergiant Games', 'game', 2020],
    ['celeste', 'Celeste', 'Maddy Makes Games', 'game', 2018],
    ['loveless', 'Loveless', 'my bloody valentine', 'music', 1991],
    ['souvlaki', 'Souvlaki', 'Slowdive', 'music', 1993],
    ['fetch-the-bolt-cutters', 'Fetch the Bolt Cutters', 'Fiona Apple', 'music', 2020],
    ['severance', 'Severance', 'Dan Erickson', 'tv', 2022],
    ['piranesi', 'Piranesi', 'Susanna Clarke', 'book', 2020],
    ['hollow-knight', 'Hollow Knight', 'Team Cherry', 'game', 2017],
    ['ok-computer', 'OK Computer', 'Radiohead', 'music', 1997]
  ].map(([key, title, credit, type, year]) => ({
    key, title, credit, type, year, src: `art/${key}.jpg`,
    aspect: { music: 1, film: .68, game: 2/3, tv: .68, book: .706 }[type]
  }));
  const media = Object.fromEntries(library.map(item => [item.key, item]));

  const conversation = [
    { id: 'rain', by: 'mira', time: '9:32', text: 'Rainy night. Last train home.' },
    { id: 'film', by: 'mira', time: '9:32', item: 'chungking-express', reactions: { heart: 2 } },
    { id: 'poster', by: 'you', time: '9:34', text: 'I can hear this poster' },
    { id: 'late', by: 'theo', time: '9:36', text: 'if you miss the train' },
    { id: 'game', by: 'theo', time: '9:36', item: 'disco-elysium', reactions: { laugh: 2 } },
    { id: 'walk', by: 'june', time: '9:39', text: 'and for the walk home' },
    { id: 'album', by: 'june', time: '9:39', item: 'in-rainbows' },
    { id: 'repeat', by: 'you', time: '9:40', text: 'Weird Fishes on repeat.' }
  ];

  // Line icons sized to work with the app's small category labels and circular controls.
  const paths = {
    controls: '<path d="M4 6h4m4 0h8M4 12h10m4 0h2M4 18h3m4 0h9"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
    back: '<path d="m15 4-8 8 8 8"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    arrow: '<path d="M12 20V4M5 11l7-7 7 7"/>',
    return: '<path d="M20 5v6a4 4 0 0 1-4 4H4m4 4-4-4 4-4"/>',
    reply: '<path d="m10 5-7.5 6.5L10 18v-4c5.7 0 9.3 1.8 11.5 6C21 12 17.7 9 10 9Z"/>',
    close: '<path d="M6 6l12 12M6 18 18 6"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    read: '<path d="m2 12 4.5 4.5L16 7m-5 8 1.5 1.5L22 7"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    more: '<g stroke="none" fill="currentColor"><circle cx="4.6" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19.4" cy="12" r="1.9"/></g>',
    heart: '<path d="M12 20.8 4.1 13C-2.7 6.1 6.8-1.4 12 6.4 17.2-1.4 26.7 6.1 19.9 13Z"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="3"/><path d="M15.5 5V4a2 2 0 0 0-2-2h-8A2.5 2.5 0 0 0 3 4.5V14a2 2 0 0 0 2 2h.3"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    library: '<rect x="8" y="7" width="13" height="14" rx="2.5"/><path d="M4 16H3.5A1.5 1.5 0 0 1 2 14.5v-10A1.5 1.5 0 0 1 3.5 3H14a1 1 0 0 1 1 1M11 14h7m-3.5-3.5v7"/>',
    layers: '<path d="m2 8 10-5 10 5-10 5L2 8Zm0 4.5 10 5 10-5M2 17l10 5 10-5"/>',
    record: '<circle cx="12" cy="12" r="9.7"/><circle cx="12" cy="12" r="3"/><path d="M5.7 12A6.3 6.3 0 0 1 12 5.7M18.3 12a6.3 6.3 0 0 1-6.3 6.3"/>',
    film: '<rect x="2" y="4" width="20" height="16" rx="2.25"/><path d="M6 4v16M18 4v16M2 9h4m12 0h4M2 15h4m12 0h4M6 12h12"/>',
    game: '<path d="M8 6h8c3 0 4 1 5 5l1 5c.65 3-2.3 4.3-4.5 2L15 15.5H9L6.5 18c-2.2 2.3-5.15 1-4.5-2l1-5c1-4 2-5 5-5Z"/><path d="M5.5 10.7h4m-2-2v4M15 11.7h.25m2.25-2h.25"/>',
    tv: '<rect x="2" y="4" width="20" height="14" rx="2.3"/><path d="M8 21h8"/>',
    book: '<path d="M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19"/>',
    moon: '<path d="M20.9 14.4A9.2 9.2 0 0 1 9.6 3.1a9.2 9.2 0 1 0 11.3 11.3Z"/>',
    phone: '<rect x="5.3" y="1.5" width="13.4" height="21" rx="3.6"/><path d="M10 4.5h4m-3.5 15h3"/>',
    replay: '<path d="M4.5 8.5A8 8 0 1 1 4.3 15M4 3v6h6"/>',
    bubbles: '<path d="M17.3 9.3c0 3.8-3.5 6.8-7.8 6.8-.9 0-1.8-.15-2.6-.4L2 17l1.35-4a6.2 6.2 0 0 1-1.5-3.7c0-3.7 3.4-6.7 7.65-6.7 4.3 0 7.8 3 7.8 6.7Z"/><path d="M20 10.9c2.7 2.1 2.8 5.6.7 7.7l1 3-3.8-1.1c-2.8.8-5.7-.1-7.1-1.9"/>',
    editorial: '<path d="M3 5h18M3 19h18M14 10h7m-7 4h7"/><rect x="3" y="9" width="7" height="6" fill="currentColor" stroke="none"/>',
    typing: '<path d="M6 18.5H4A2.5 2.5 0 0 1 1.5 16V7A2.5 2.5 0 0 1 4 4.5h16A2.5 2.5 0 0 1 22.5 7v9a2.5 2.5 0 0 1-2.5 2.5h-9L6 22Z"/><g fill="currentColor" stroke="none"><circle cx="6.5" cy="11.5" r="1.35"/><circle cx="12" cy="11.5" r="1.35"/><circle cx="17.5" cy="11.5" r="1.35"/></g>',
    circle: '<circle cx="9" cy="9.5" r="6.3"/><circle cx="15" cy="14.5" r="6.3"/>',
    members: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1Zm13-15a3.3 3.3 0 0 1 0 6.4M18 14c2.6.8 4 2.6 4 5v1h-3"/>',
    invite: '<circle cx="9" cy="7.5" r="3.8"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1Zm17-14v7m-3.5-3.5h7"/>',
    wave: '<path d="M2 11v2m4-6v10M10 3v18m4-14v10m4-8v6m4-4v2"/>',
    poll: '<rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="4" width="4" height="17" rx="1"/><rect x="17" y="8" width="4" height="13" rx="1"/>',
    eye: '<path d="m3 3 18 18M7 6.5Q4 8 1.5 12 7 21 16 18m-5-13q7-1 11.5 7L20 15.5"/><path d="M9 10a3.5 3.5 0 0 0 5 5"/>',
    bookmark: '<path d="M5.5 4.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v17l-6.5-5-6.5 5Z"/>'
  };
  const icon = (name, size = 20) =>
    `<svg aria-hidden="true" class="icon i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;

  const reactions = {
    heart: ['Heart', '❤️'],
    laugh: ['Laugh', '😂'],
    fire: ['Fire', '🔥'],
    eyes: ['Adding to my queue', '👀'],
    gem: ['Instant classic', '💎'],
    spin: ['On repeat', '<span class="little-record" aria-hidden="true"></span>']
  };

  return { looks, scenes, people, types, library, media, conversation, icon, reactions };
})();
