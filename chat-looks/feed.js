/* Paths into the same chat from the app shell. All actions stay in memory. */
const FeedPreview = (() => {
  'use strict';
  const { media, library, types, people, icon } = CircleCatalog;
  const { avatar, cover, sheet } = CircleViews;
  const states = {
    feed: ['Feed', 'Floating Circle', 'feed'],
    'feed-float-open': ['Open Circle', 'Tap the shortcut', 'circle'],
    discover: ['Discover', 'Slide from Feed', 'layers'],
    'feed-nocircle': ['No Circle', 'Top entry', 'members'],
    'feed-remove': ['Remove entry', 'Hold Circle', 'minus'],
    'circle-sheet': ['Invite or join', 'Tap Circle', 'invite'],
    'float-typing': ['Typing', 'Category animation', 'wave'],
    'circle-tab': ['Circle', 'Active group', 'circle'],
    'circle-tab-nocircle': ['No Circle', 'Invite, start or join', 'invite'],
    'bubble-remove': ['Hide shortcut', 'Hold the cover', 'minus'],
    'bubble-hidden': ['Hidden', 'Return via Circle', 'eye']
  };
  const cats = { music: 'music', film: 'film', tv: 'tv', games: 'game', books: 'book' };
  const art = {
    music: 'in-rainbows', film: 'chungking-express', tv: 'severance', games: 'disco-elysium', books: 'piranesi'
  };
  const tabIcons = {
    queue: '<path d="M3 5h18M3 10h11M3 15h17M3 20h10"/>',
    collection: '<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
    spin: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    feed: '<circle cx="5" cy="19" r="1.8" fill="currentColor"/><path d="M4 12a8 8 0 0 1 8 8M4 7a13 13 0 0 1 13 13M4 2a18 18 0 0 1 18 18"/>',
    profile: '<circle cx="12" cy="8" r="4.5"/><path d="M3 21a9 7 0 0 1 18 0Z"/>',
    bell: '<path d="M3 17h18l-2.5-4V9a6.5 6.5 0 0 0-13 0v4ZM10 21h4"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    note: '<path d="M10 16V5l10-2v11M10 9l10-2"/><ellipse cx="6.5" cy="17" rx="3.5" ry="2.6" fill="currentColor"/><ellipse cx="16.5" cy="15" rx="3.5" ry="2.6" fill="currentColor"/>'
  };
  const glyph = (id, size = 20) => tabIcons[id] ?
    `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${tabIcons[id]}</svg>` : icon(id, size);
  const tabs = { queue:'Queue', collection:'Library', spin:'Spin', feed:'Feed', profile:'You' };
  const titles = { music:'Music', film:'Film', tv:'TV', games:'Games', books:'Books' };
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const shortcut = (key, text, symbol, value = '', hint = '') =>
    `<button class="action-row" data-entry="${key}" data-value="${value}">${glyph(symbol)}<span>${text}${hint ? `<small>${hint}</small>` : ''}</span>${icon('next',14)}</button>`;

  function controls(integrated) {
    const links = integrated
      ? ['feed','discover','circle-tab','circle-tab-nocircle','bubble-remove','bubble-hidden']
      : ['feed','feed-float-open','discover','feed-nocircle','feed-remove','circle-sheet'];
    return `<div class="membership switch" role="group" aria-label="Membership">
        <button data-entry="member" data-value="yes">In a Circle</button>
        <button data-entry="member" data-value="no">Not in a Circle</button>
      </div>
      <nav class="scenes" aria-label="Circle entry scenes">
        ${links.map(id=>[id, states[id]]).map(([id,[title,hint,symbol]])=>
          `<button data-action="scene" data-value="${id}">${glyph(symbol)}<span>${title}</span><small>${hint}</small>${icon('next',13)}</button>`
        ).join('')}
      </nav>
      <button class="typing-demo" data-entry="typing" role="switch" aria-label="Floating Circle typing demo">
        ${icon('typing',18)}Typing demo<i></i>
      </button>
      <div class="cat-picker" aria-label="Typing category" role="group">
        ${Object.entries(cats).map(([id,type]) =>
          `<button data-entry="category" data-value="${id}" class="${type}">${glyph(types[type][2],17)}${titles[id]}</button>`
        ).join('')}
      </div>`;
  }

  function feedCard(key, who, score, review, time) {
    const item = media[key];
    return `<article class="feed-card ${item.type}" style="--art:url('${item.src}')">
      <div class="reviewer">${avatar(who)}<strong>${people[who].name}</strong> reviewed <span class="mono">${time}</span></div>
      <button class="review-item" data-entry="detail" data-value="${key}">
        ${cover(item)}<span><span class="tag eyebrow">${glyph(types[item.type][2],14)} ${types[item.type][0]} <i></i> ${item.year}</span>
        <strong>${item.title}</strong><small>${item.credit}</small><b class="rating">${score}<small>/ 10</small></b></span>
      </button>
      <p>${review}</p>
      <div class="post-actions">
        <button data-entry="like" aria-label="Like review" aria-pressed="false">${icon('heart',18)}<span>4</span></button>
        <button data-entry="comments" data-value="${key}" aria-label="Comments">${icon('bubbles',18)}2</button>
        <button data-entry="queue" data-value="${key}" aria-label="Save ${item.title}">${icon('bookmark',18)}</button>
      </div>
    </article>`;
  }

  function friendsFeed() {
    const rail = [['mira','imaginal-disk'],['theo','donuts'],['june','souvlaki']];
    return `<div class="feed-heading"><span class="live-dot"></span>Now playing <small>3 friends</small></div>
      <div class="playing-rail">${rail.map(([who,key])=>
        `<button data-entry="detail" data-value="${key}" class="now">
          ${cover(media[key])}
          <span class="rail-id">${avatar(who)}<strong>${people[who].name}</strong>${icon('wave',16)}</span>
          <span class="rail-copy"><strong>${media[key].title}</strong><small>${media[key].credit}</small></span>
        </button>`).join('')}</div>
      <div class="feed-heading">Activity</div>
      ${feedCard('portrait-lady-on-fire','june','9.5','That last look. I let the credits roll all the way to the end.','12m')}
      ${feedCard('hades','theo','9.0','I keep taking the long way back just to hear what everyone has to say.','1h')}
      ${feedCard('piranesi','mira','9.5','Drew a map of the halls in the back of my copy. Got lost anyway.','3h')}`;
  }

  function shelf(keys, numbered = false) {
    return keys.map((key,i) => {
      const item = media[key];
      return `<button class="feed-shelf ${item.type}" data-entry="detail" data-value="${key}">
        ${numbered ? `<b class="mono">0${i+1}</b>` : ''}
        <span>${cover(item)}</span>
        <span><span class="tag eyebrow">${types[item.type][0]}</span><strong>${item.title}</strong><small>${item.credit}</small></span>${icon('next',15)}
      </button>`;
    }).join('');
  }

  function discover() {
    return `<div class="feed-heading">Trending in your circle <small>This week</small></div>
      <button class="trending" data-entry="detail" data-value="chungking-express">
        <img src="art/chungking-express.jpg" alt="">
        <span><small class="eyebrow">${icon('film',14)} Film · 1994</small>
        <strong>Chungking Express</strong><small>3 friends watched this week</small></span>
      </button>
      ${shelf(['in-rainbows','celeste','severance'],true)}
      <div class="feed-heading">Popular reviews</div>
      ${feedCard('piranesi','mira','9.5','Drew a map of the halls in the back of my copy. Got lost anyway.','3h')}`;
  }

  function otherPage(tab, saved, spinning) {
    if (tab === 'collection') return `<div class="feed-heading">Your library <small>16 titles</small></div>
      <div class="feed-covers">${library.map(item => `<button data-entry="detail" data-value="${item.key}" aria-label="${item.title}">${cover(item)}</button>`).join('')}</div>`;
    if (tab === 'spin') {
      const item = media[spinning];
      return `<div class="spin-page"><div class="feed-heading">Your next listen</div>${cover(item)}
        <h3>${item.title}</h3><p>${item.credit}</p><button class="solid" data-entry="spin">${icon('replay')}Spin again</button></div>`;
    }
    if (tab === 'profile') return `<div class="feed-profile">${avatar('you')}<h3>You</h3><p>16 titles · 5 categories</p></div>
      <div class="feed-heading">Recent favorites</div>${shelf(['in-rainbows','hades','severance','souvlaki'])}`;
    return `<div class="feed-heading">Up next</div>${shelf([...new Set([...saved,'ok-computer','mulholland-dr','hollow-knight','piranesi','severance'])],true)}`;
  }

  function welcomeActions() {
    return shortcut('invite', 'Invite a friend', 'invite', '', 'Pick who you want to start with')
      + shortcut('start', 'Start a Circle', 'plus', '', 'Listen to an album together')
      + shortcut('join', 'Join a Circle', 'circle', '', 'Use a Circle invitation');
  }

  function circleHome(member) {
    if (!member) return `<div class="circle-welcome">
      <div class="welcome-art" aria-hidden="true">${['imaginal-disk','in-rainbows','souvlaki'].map(key=>cover(media[key])).join('')}</div>
      <h3>Buddy Circles</h3>
      <p>Pick something together. Share notes as you go, with spoilers in a separate chat.</p>
      <div class="actions">${welcomeActions()}</div>
    </div>`;
    const album = media['in-rainbows'];
    return `<div class="current-circle">
      <div class="feed-heading">Your Circle <small>4 members</small></div>
      <button class="circle-feature" data-entry="open">
        <span class="circle-billboard">
          <span class="eyebrow">${icon('wave',16)} Music Circle</span>
          <strong>Night Shift</strong>
          <span class="circle-friends">${['you','mira','theo','june'].map(avatar).join('')}</span>
        </span>
        <span class="sleeve"><i class="vinyl"></i>${cover(album)}</span>
        <span class="current-album"><span>Now listening</span><strong>In Rainbows</strong> · Radiohead ${icon('next',16)}</span>
      </button>
      <div class="circle-links">
        <button class="action-row" data-action="tab" data-value="chat">${icon('bubbles')}<span>Chat<small class="last-message"></small></span>${icon('next',14)}</button>
        <button class="action-row" data-action="tab" data-value="polls">${icon('poll')}<span>Polls<small>What’s next on the turntable?</small></span>${icon('next',14)}</button>
        <button class="action-row" data-action="tab" data-value="members">${icon('members')}<span>Members<small>You, Mira, Theo and June</small></span>${icon('next',14)}</button>
      </div>
      <button class="orb-setting" data-entry="toggle-orb" role="switch">${icon('circle',20)} Floating shortcut<i></i></button>
    </div>`;
  }

  function entryPage(integrated) {
    return `<header class="app-heading">
      <h2>Feed</h2>
      <button class="round" data-entry="alerts" aria-label="Notifications">${glyph('bell',18)}</button>
      <button class="round" data-entry="options" aria-label="Feed options">${icon('more')}</button>
    </header>
    <div class="feed-switch">
      <nav aria-label="Feed sections">
        <span class="sliding-ink"></span>
        <button data-entry="segment" data-value="feed">Feed</button>
        <button data-entry="segment" data-value="discover">Discover</button>
        ${integrated ? '<button data-entry="segment" data-value="circle">Circle</button>' : ''}
      </nav>
      ${integrated ? '' : `<div class="circle-entry">
        <button data-entry="join-menu" title="Hold to remove">${icon('circle',18)}Circle</button>
        <button data-entry="remove" aria-label="Remove Circle entry"><span></span></button>
      </div>`}
    </div>
    <div class="feed-body">
      <div class="app-scroll" id="friendsFeed">${friendsFeed()}</div>
      <div class="app-scroll" id="discoverFeed">${discover()}</div>
      ${integrated ? '<div class="app-scroll" id="circleFeed" inert></div>' : ''}
      <div class="app-scroll" id="otherTab" hidden></div>
    </div>
    <nav class="app-tabs" aria-label="App tabs">${Object.entries(tabs).map(([key,name]) =>
      `<button data-entry="tab" data-value="${key}">${glyph(key,21)}${name}</button>`).join('')}
    </nav>`;
  }

  function orb(category, typing) {
    const type = cats[category];
    const symbol = category === 'music' ? 'note' : types[type][2];
    return `<span class="orb-inner" aria-hidden="true">
      ${typing ? `<span class="orb-typing">${glyph(symbol,13).repeat(3)}</span>` :
        `<span class="orb-friends">${avatar('mira')}${avatar('theo')}${avatar('june')}</span>
         ${cover(media[art[category]],'orb-art')}<span class="orb-print">N<span>S</span></span>`}
    </span><span class="orb-unread" aria-hidden="true"></span>`;
  }

  function create({ saved, present, dismiss, route, openCircle, navigate, sync, toast, motion, stopReplay, design, lastMessage }) {
    const panel = $('#feedPanel');
    const shortcutButton = $('#circleOrb');
    let active = false, member = true, demo = false, editing = false, removed = false;
    let tab = 'feed', segment = 'feed', category = 'music', spinning = 'fetch-the-bolt-cutters';
    let hold, held = false, orbHidden = false, messageTyping = false;
    const integrated = () => design() === 'b';
    const dock = $('#orbDock');
    const minus = $('.orb-minus');
    const panels = $('#panels');

    function changeDesign() {
      clearTimeout(hold);
      held = editing = removed = false;
      $('#entryControls').innerHTML = controls(integrated());
      $('#showFeed').textContent = integrated() ? 'Feed & Circle' : 'Circle access';
      if (!integrated() && segment === 'circle') segment = 'feed';
      panel.replaceChildren();
      refresh();
    }

    function currentScene(overlayKind) {
      if ($('#panels').dataset.open === 'circle') return 'feed-float-open';
      if (overlayKind === 'circle-sheet') return 'circle-sheet';
      if (editing) return integrated() ? 'bubble-remove' : 'feed-remove';
      if (segment === 'circle' && tab === 'feed') return member ? 'circle-tab' : 'circle-tab-nocircle';
      if (integrated() && member && orbHidden && segment === 'feed') return 'bubble-hidden';
      if (member && demo) return 'float-typing';
      if (segment === 'discover' && tab === 'feed') return 'discover';
      return member ? 'feed' : 'feed-nocircle';
    }

    // Updating the live typing marks never rebuilds or scrolls a Feed tab.
    function refreshOrb() {
      const connected = active || integrated();
      const visible = connected && member && !(integrated() && orbHidden);
      document.documentElement.dataset.orb = String(visible);
      dock.hidden = shortcutButton.hidden = !visible;
      minus.hidden = !integrated() || !editing;
      if (!connected) return;
      const typing = (demo || messageTyping) && member;
      const code = category + typing;
      if (shortcutButton.dataset.demo !== code) {
        shortcutButton.innerHTML = orb(category, typing);
        shortcutButton.dataset.demo = code;
        shortcutButton.className = cats[category] + (typing ? ' active-typing' : '');
        shortcutButton.setAttribute('aria-label', typing ? `Open Circle · ${titles[category]} · Mira is typing` : 'Open Night Shift Circle');
        motion(shortcutButton, [{ transform:'scale(.86)', opacity:.8 },{ transform:'none',opacity:1 }]);
      }
      shortcutButton.title = integrated() ? 'Open Circle · Hold to hide' : 'Open Circle';
    }

    function refresh() {
      document.documentElement.dataset.entry = String(active);
      refreshOrb();
      if (!active) return;
      if (!panel.children.length) panel.innerHTML = entryPage(integrated());
      const social = tab === 'feed';
      $('.app-heading h2').textContent = tabs[tab];
      panel.dataset.segment = segment;
      panel.dataset.member = String(member);
      panel.dataset.removed = String(removed);
      panel.dataset.editing = String(editing);
      $('.feed-switch').hidden = !social;
      $('#friendsFeed').hidden = $('#discoverFeed').hidden = !social;
      $('#friendsFeed').inert = segment !== 'feed';
      $('#discoverFeed').inert = segment !== 'discover';
      $('#otherTab').hidden = social;
      if (!social) $('#otherTab').innerHTML = otherPage(tab, saved, spinning);
      if (integrated()) {
        const home = $('#circleFeed');
        home.hidden = !social;
        home.inert = segment !== 'circle';
        if (home.dataset.member !== String(member)) {
          home.dataset.member = String(member);
          home.innerHTML = circleHome(member);
          home.scrollTop = 0;
        }
        if (member) {
          $('.orb-setting').setAttribute('aria-checked', String(!orbHidden));
          $('.last-message').textContent = lastMessage();
        }
      }
      for (const [cmd,value] of Object.entries({member:member?'yes':'no',category,segment,tab})) {
        $$(`[data-entry="${cmd}"]`).forEach(b=>b.setAttribute('aria-pressed', b.dataset.value === value));
      }
      $$('[data-entry="typing"]').forEach(b=>b.setAttribute('aria-checked', demo && member));
      $$('[data-entry="queue"]').forEach(b=>b.setAttribute('aria-pressed', saved.has(b.dataset.value)));
    }

    function returnApp() {
      dismiss(false);
      active = true;
      editing = false;
      refresh();
      navigate('feed');
      sync();
    }

    function popup(kind, title, content) {
      present(kind, sheet(title, `<div class="sheet-scroll"><div class="actions">${content}</div></div>`, 'access-sheet'));
    }

    function joinMenu() {
      popup('circle-sheet','Buddy Circles',welcomeActions());
      sync();
    }

    function showScene(name, cat = 'music') {
      active = true;
      member = !['feed-nocircle','circle-sheet','circle-tab-nocircle'].includes(name) && (integrated() || name !== 'feed-remove');
      category = Object.hasOwn(cats,cat) ? cat : 'music';
      tab = 'feed';
      segment = name === 'discover' ? 'discover' : integrated() && name.startsWith('circle-tab') ? 'circle' : 'feed';
      editing = name === 'feed-remove' || (integrated() && name === 'bubble-remove');
      orbHidden = integrated() && name === 'bubble-hidden';
      removed = false;
      messageTyping = false;
      demo = name === 'float-typing';
      refresh();
      $$('.app-scroll').forEach(el=>el.scrollTop = 0);
      $('.playing-rail').scrollLeft = 0;
      navigate('feed');
      if (name === 'circle-sheet') joinMenu();
      else if (name === 'feed-float-open') openCircle();
      else sync();
    }

    function switchSegment(next) {
      editing = false;
      segment = next;
      refresh();
      sync();
    }

    function layoutSwitch(change) {
      const bar = $('.feed-switch nav');
      const oldWidth = bar.offsetWidth;
      change();
      refresh();
      const ratio = oldWidth / bar.offsetWidth;
      if (isFinite(ratio) && ratio !== 1) motion(bar, [{transform:`scaleX(${ratio})`},{transform:'scaleX(1)'}],340,'cubic-bezier(.2,.87,.28,1.02)');
    }

    function setMembership(value) {
      if (value === 'no' && member === false && removed) toast('Circle entry restored');
      layoutSwitch(()=>{
        member = value === 'yes';
        messageTyping = orbHidden = editing = removed = demo = false;
        tab = segment = 'feed';
      });
      returnApp();
    }

    function demoTyping(cat) {
      messageTyping = false;
      demo = cat ? true : !demo;
      if (cat) category = cat;
      member = true;
      orbHidden = removed = editing = false;
      tab = segment = 'feed';
      returnApp();
    }

    function openFromShortcut() {
      if (held) { held = false; return; }
      if (cancelEdit()) return;
      const atCircle = $('#panels').dataset.open === 'circle';
      openCircle();
      if (atCircle) {
        motion($('.pulse-hero'), [{transform:'scale(.97)'},{transform:'none'}]);
      }
    }

    function cancelEdit() {
      if (!editing) return false;
      held = editing = false;
      clearTimeout(hold);
      refresh();
      sync();
      return true;
    }

    function setOrbHidden(hidden) {
      if (!integrated() || !member) return;
      dismiss();
      held = editing = false;
      const finish = () => {
        if (!integrated() || !member) return;
        orbHidden = hidden;
        if (hidden) demo = false;
        refresh();
        sync();
        if (hidden) toast('Shortcut hidden · Find Circle in Feed');
        else motion(dock, [{transform:'scale(.65)',opacity:0},{transform:'scale(1)',opacity:1}],340);
      };
      const out = hidden && motion(dock, [
        { opacity:1, transform:'scale(1)' }, { opacity:0, transform:'scale(.5)' }
      ], 170, 'ease-in');
      if (out) out.finished.then(finish);
      else finish();
    }

    function feedOptions() {
      const list = shortcut('chat-demo','Chat preview','bubbles') +
        shortcut('appearance','Switch to ' + (document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'), 'sun') +
        shortcut('member',member ? 'Preview without a Circle' : 'Preview in a Circle','circle',member ? 'no' : 'yes') +
        (removed ? shortcut('member','Restore Circle entry','plus','no') : '') +
        (integrated() && member && orbHidden ? shortcut('toggle-orb','Show floating shortcut','plus') : '') +
        (member ? shortcut('typing',demo ? 'Stop typing demo' : 'Start typing demo','typing') : '') +
        (demo ? Object.keys(cats).map(c=>shortcut('category',titles[c],types[cats[c]][2],c)).join('') : '') +
        (document.documentElement.dataset.frame === '0' ? '<button class="action-row" data-action="frame">' + icon('phone') + 'Show preview controls</button>' : '');
      popup('feed-options','Preview options', list);
    }

    function feedDetail(key) {
      const item = media[key];
      const detail = `<div class="sheet-scroll">
        <div class="detail ${item.type}"><div class="big-art" style="--art:url('${item.src}')">${cover(item)}</div>
          <div class="tag eyebrow">${types[item.type][0]}<i></i>${item.year}</div><h3>${item.title}</h3><p>${item.credit}</p>
        </div>
        <button data-entry="queue" data-value="${key}" class="solid wide">${saved.has(key) ? 'Remove from queue' : 'Add to queue'}</button>
        </div>`;
      present('feed-detail', sheet('Culture Stack',detail));
    }

    const commands = {
      open: openFromShortcut, member:setMembership, category:demoTyping, typing:()=>demoTyping(),
      options:feedOptions, segment:switchSegment, detail:feedDetail,
      'chat-demo':()=>route('chat'),
      'hide-orb':()=>setOrbHidden(true),
      'toggle-orb':()=>setOrbHidden(!orbHidden),
      appearance:()=>{
        const value = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        $(`.mast [data-action="theme"][data-value="${value}"]`).click();
        dismiss();
      },
      alerts:()=>popup('alerts','Notifications',member ?
        shortcut('open','Night Shift','bubbles','','June shared In Rainbows') :
        shortcut('join','Night Shift','invite','','Mira invited you to join a Circle')),
      tab:value=>{
        if (tab === value) $(tab === 'feed' ? '.app-scroll:not([inert]):not([hidden])' : '#otherTab').scrollTop = 0;
        tab = value;
        editing = false;
        refresh();
        motion($('.feed-body'),[{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}]);
        sync();
      },
      'join-menu':()=>{
        if (held) { held = false; return; }
        if (editing) { editing=false;refresh();sync();return; }
        joinMenu();
      },
      remove:()=>{
        const hide = () => { layoutSwitch(()=>{removed=true;editing=false;});sync();toast('Circle entry removed'); };
        const out = motion($('.circle-entry'), [{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.65)'}],160,'ease-in');
        if (out) out.finished.then(hide); else hide();
      },
      invite:()=>popup('friends','Invite to a Circle', ['mira','theo','june'].map(id=>
        `<button class="action-row" data-entry="pick-friend">${avatar(id)}<span>${people[id].name}</span>${icon('plus',17)}</button>`).join('')),
      'pick-friend':(_,b)=>{
        const selected = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed',selected);
        $('.icon',b).outerHTML = icon(selected?'check':'plus',17);
        if (!$('.access-sheet .wide')) $('.access-sheet .sheet-scroll').insertAdjacentHTML('beforeend','<button class="solid wide" data-entry="start">Continue</button>');
        $('.access-sheet .wide').disabled = !$('.access-sheet [aria-pressed="true"]');
      },
      start:()=>present('start',sheet('Start a Circle',`<div class="sheet-scroll">
        <div class="shared-item">${cover(media['in-rainbows'])}<span><strong>Night Shift</strong><small>In Rainbows · Radiohead</small></span></div>
        <p>This sample Circle and its invitations stay in the prototype.</p>
        <button class="solid wide" data-entry="accept">Start Night Shift</button></div>`)),
      join:()=>present('join',sheet('Join a Circle',`<div class="sheet-scroll">
        <div class="shared-item">${cover(media['in-rainbows'])}<span><strong>Night Shift</strong><small>Music Circle · 3 members</small></span></div>
        <p>Mira invited you to listen to In Rainbows together.</p>
        <button class="solid wide" data-entry="accept">Join Night Shift</button></div>`)),
      accept:()=>{member=true;refresh();openFromShortcut();},
      like:(_,button)=>{
        const liked = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed',liked);
        $('span',button).textContent = liked ? 5 : 4;
      },
      comments:key=>popup('comments','Comments',
        `<div class="feed-comment">${avatar('mira')}<span><b>Mira</b>This has been in my queue forever.</span></div>
         <div class="feed-comment">${avatar('theo')}<span><b>Theo</b>${media[key].title} for our next pick?</span></div>`),
      queue:key=>{
        if (saved.has(key)) saved.delete(key); else saved.add(key);
        refresh();
        dismiss();
        toast(saved.has(key)?'Added to your queue':'Removed from your queue');
      },
      spin:()=>{
        const albums = library.filter(i=>i.type === 'music');
        spinning = albums[(albums.findIndex(i=>i.key === spinning)+1)%albums.length].key;
        refresh();
        motion($('.spin-page .cover'),[{transform:'rotate(-16deg) scale(.81)',opacity:.25},{transform:'none',opacity:1}],420);
      }
    };

    document.addEventListener('click',event=>{
      const button = event.target.closest('button[data-entry]');
      if (!button) return;
      stopReplay();
      commands[button.dataset.entry](button.dataset.value,button);
    });
    function revealMinus() {
      clearTimeout(hold);
      held = editing = true;
      refresh();
      sync();
      const badge = integrated() ? minus : $('[data-entry="remove"]');
      motion(badge, [{transform:'scale(.55)',opacity:.4},{transform:'scale(1)',opacity:1}]);
    }

    const removable = () => integrated() ? '#circleOrb' : '[data-entry="join-menu"]';
    document.addEventListener('pointerdown',event=>{
      if (!event.isPrimary) return;
      held = false;
      if (editing && !event.target.closest(integrated() ? '#orbDock' : '.circle-entry')) cancelEdit();
    },true);
    panels.addEventListener('pointerdown',event=>{
      const button=event.target.closest(removable());
      clearTimeout(hold);
      if (!button || !event.isPrimary || event.button !== 0) return;
      const x = event.clientX, y = event.clientY;
      const moved = e=>{if (Math.hypot(e.clientX-x,e.clientY-y)>9)clearTimeout(hold);};
      button.setPointerCapture(event.pointerId);
      button.addEventListener('pointermove',moved);
      button.addEventListener('lostpointercapture',()=>{clearTimeout(hold);button.removeEventListener('pointermove',moved);},{once:true});
      hold = setTimeout(revealMinus,450);
    });
    panels.addEventListener('contextmenu',event=>{
      if (!event.target.closest(removable())) return;
      event.preventDefault();
      revealMinus();
    });
    panels.addEventListener('keydown',event=>{
      if (!event.target.closest(removable())) return;
      if (event.key === 'ContextMenu' || event.key === 'Delete' || (event.shiftKey && event.key === 'F10')) {
        event.preventDefault();
        revealMinus();
        held = false;
        (integrated() ? minus : $('[data-entry="remove"]')).focus({preventScroll:true});
      }
    });

    changeDesign();

    return {
      showScene, currentScene, returnApp, changeDesign, cancelEdit,
      setTyping(value){
        if (messageTyping === value) return;
        messageTyping = value;
        refreshOrb();
      },
      exit(){
        messageTyping = active = demo = held = editing = removed = false;
        tab = segment = 'feed';
        category = 'music';
        member = true;
        clearTimeout(hold);
        refresh();
      },
      get connected(){return active || integrated();},
      get active(){return active;},
      get category(){return category;},
      get demo(){return demo;}
    };
  }

  return { create, states };
})();
