/* Templates shared by the phone-sized pages and the comparison view. */
const CircleViews = (() => {
  'use strict';
  const { looks, scenes, people, types, media, library, icon, reactions } = CircleCatalog;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const avatar = id => {
    const { initial, colors } = people[id];
    return `<span aria-hidden="true" class="avatar" style="--top:${colors[0]};--base:${colors[1]}">${initial}</span>`;
  };
  const cover = (item, extra = '') => `<img draggable="false" alt="" class="cover ${extra}" style="--aspect:${item.aspect}" src="${item.src}">`;
  const circleButton = (action, label, glyph, extra = '', size = 20) =>
    `<button type="button" class="round ${extra}" data-action="${action}" aria-label="${label}" title="${label}">${icon(glyph, size)}</button>`;
  const picker = (group, contents) => `<div role="group" aria-label="${group}" class="switch">${contents}</div>`;

  function lookPicker() {
    return picker('Chat design', Object.entries(looks).map(([id, look]) =>
      `<button data-action="look" data-value="${id}" title="${look.name}">${icon(look.icon, 17)}<span>Look ${id.toUpperCase()}</span></button>`
    ).join(''));
  }

  function themePicker() {
    return picker('Liner Notes appearance', ['light', 'dark'].map(theme => {
      const label = theme === 'light' ? 'Light' : 'Dark';
      return `<button data-action="theme" data-value="${theme}" aria-label="${label}" title="${label} · Liner Notes">${icon(theme === 'light' ? 'sun' : 'moon', 17)}</button>`;
    }).join(''));
  }

  const status = `<div class="status" aria-hidden="true">
    <span>9:41</span><i class="island"></i>
    <svg class="signal" viewBox="0 0 78 14" width="78" height="14" fill="currentColor">
      <rect y="8" width="3.5" height="5" rx="1"/><rect x="5" y="6" width="3.5" height="7" rx="1"/><rect x="10" y="3.5" width="3.5" height="9.5" rx="1"/><rect x="15" y="1" width="3.5" height="12" rx="1"/>
      <path d="M24 4Q33.2-4 42.4 4l-1.9 2.1Q33.2-.1 26 6.1zm3.3 3.5q5.9-5.1 11.8 0l-2 2.1a5.9 5.9 0 0 0-7.8 0zm3.3 3.5a4 4 0 0 1 5.2 0l-2.6 2.9Z"/>
      <rect x="48.3" y="1" width="25" height="12.1" rx="3.7" stroke="currentColor" fill="none" opacity=".43"/><path d="M75 5q3.5 2 0 4Z" opacity=".5"/><rect x="50" y="2.65" width="21.6" height="8.8" rx="2.3"/>
    </svg>
  </div>`;

  function shell() {
    return `<header class="mast">
      <div class="wordmark"><img src="mark.png" width="37" height="37" alt="">Culture Stack</div>
      <nav aria-label="Compare looks" class="looks">${lookPicker()}</nav>
      <div class="utilities">
        <button class="frame-control" data-action="frame" aria-label="Hide phone frame" title="Hide phone frame">${icon('phone', 19)}<span>Phone frame</span></button>
        <div class="themes">${themePicker()}</div>
        <button id="mobileControls" class="round" data-action="controls" aria-controls="guide" aria-expanded="false" aria-label="Preview controls">${icon('controls',18)}</button>
      </div>
    </header>
    <main class="stage">
      <section class="guide" id="guide" aria-label="Prototype controls">
        <p class="eyebrow overline">Buddy Circles <i></i> <span id="letter"></span></p>
        <h1 id="lookName"></h1>
        <p id="description"></p>
        <div class="scene-heading">
          <div class="preview-tabs" role="group" aria-label="Preview section">
            <button class="eyebrow" data-action="scene" data-value="chat" id="showChat">Chat</button>
            <button class="eyebrow" data-action="scene" data-value="feed" id="showFeed">Circle access</button>
          </div>
          <button class="replay" data-action="replay" aria-label="Replay" title="Replay the transition from Circle to chat">${icon('replay', 17)}Replay</button>
        </div>
        <nav class="scenes" aria-label="Preview states">
          ${Object.entries(scenes).map(([id, [name, hint, glyph]]) =>
            `<button data-action="scene" data-value="${id}">${icon(glyph)}<span>${name}</span><small>${hint}</small>${icon('next', 13)}</button>`
          ).join('')}
        </nav>
        <div id="entryControls"></div>
      </section>
      <div class="device-space">
        <div class="device">
          <div class="bezel" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <div id="screen" role="region" aria-label="Night Shift circle prototype">
            <div id="panels">
              <section id="feedPanel" class="panel" aria-label="App tabs" inert></section>
              <section id="circlePanel" class="panel" aria-label="Circle details"></section>
              <section id="chatPanel" class="panel" aria-label="Night Shift chat">
                <div id="ambience" aria-hidden="true"></div>
                <header id="chatNav" class="phone-nav"></header>
                <div id="thread" aria-label="Messages" role="log" aria-live="off" tabindex="0"></div>
                <footer id="composer">
                  <button class="round newest" data-action="newest" aria-label="Scroll to latest message" hidden>${icon('arrow')}</button>
                  <div id="quoteBar" hidden></div>
                  <form id="sendForm">
                    ${circleButton('library', 'Share from library', 'library', 'add-media', 24)}
                    <div class="field">
                      <textarea rows="1" id="draft" aria-label="Message the circle" placeholder="Message the circle" enterkeyhint="send"></textarea>
                      <button class="send" type="submit" aria-label="Send message" disabled>${icon('arrow', 21)}</button>
                    </div>
                  </form>
                </footer>
              </section>
              <div id="orbDock" hidden>
                <button id="circleOrb" data-entry="open" aria-label="Open Night Shift Circle" hidden></button>
                <button class="orb-minus" data-entry="hide-orb" aria-label="Hide floating Circle shortcut" hidden><span></span></button>
              </div>
            </div>
            ${status}
            <div id="overlay" hidden></div>
            <div class="home-bar" aria-hidden="true"></div>
            <div id="toast" role="status" aria-live="polite"></div>
            <div id="announcer" class="sr-only" aria-live="polite"></div>
          </div>
        </div>
      </div>
    </main>`;
  }

  function chatNav(look, spoiler) {
    const title = spoiler ? 'Spoilers' : 'Night Shift';
    const label = spoiler ? 'Back to spoiler-free chat' : 'Back to Circle';
    const sub = spoiler ? 'Night Shift' : '4 members';
    const sleeves = ['chungking-express', 'disco-elysium', 'in-rainbows'].map(k => cover(media[k])).join('');
    const fan = `<span class="sleeves" aria-hidden="true">${sleeves}</span>`;
    const titleButton = `<button class="chat-identity" data-action="shared" aria-label="${title} · Shared in chat">
      ${look === 'a' ? fan : ''}
      <span class="nav-copy">
        <strong>${title}${look !== 'c' ? icon('next', 12) : ''}</strong>
        ${look !== 'c' ? `<small>${sub}${look === 'b' && !spoiler ? ' · Spoiler-free' : ''}</small>` : ''}
      </span>
    </button>`;
    return `${circleButton('back', label, 'back', 'back', 21)}
      ${titleButton}
      ${circleButton('menu', 'Chat options', 'more', 'options', 21)}`;
  }

  function timeLine(look, spoiler) {
    if (look === 'c') return `<div class="dateline eyebrow"><span class="registration" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>${spoiler ? 'Spoilers' : 'Circle chat'}</span><b></b><span>Today</span><span class="date-dot">/</span><span>4 members</span></div>`;
    return `<div class="today">Today <span>9:32 PM</span></div>`;
  }

  function circle(tab, count, vote, fromFeed) {
    const album = media['in-rainbows'];
    const roster = ['you', 'mira', 'theo', 'june'];
    const mean = Math.round(roster.reduce((p, key) => p + people[key].progress, 0) / roster.length);
    const tabs = ['Overview', 'Chat', 'Polls', 'Members'].map(name => {
      const id = name.toLowerCase();
      const total = id === 'chat' ? count : id === 'polls' ? 1 : 0;
      return `<button data-action="tab" data-value="${id}" aria-pressed="${id === tab}">${name}${total ? `<span>${total}</span>` : ''}</button>`;
    }).join('');
    const rosterList = roster.map(id => {
      const p = people[id];
      if (tab === 'members') return `<div class="member">${avatar(id)}<strong>${p.name}</strong><span>${id === 'mira' ? 'Host' : 'Member'}</span></div>`;
      return `<div class="progress-row">
        ${avatar(id)}<div class="progress-detail"><strong>${p.name}</strong><small>${p.track}</small>
          <div class="meter"><i style="width:${p.progress}%;background:${p.colors[1]}"></i></div>
        </div><span class="mono">${p.progress}%</span>
      </div>`;
    }).join('');
    const overview = `<div class="section-card">
      <div class="section-title"><h3>Listening together</h3><span class="mono"><b>${mean}%</b> avg</span></div>
      ${rosterList}</div>
      <button class="next-pick section-card" data-action="tab" data-value="polls">${icon('poll', 21)}
        <span><small>Next pick · ${3 + Number(!!vote)} votes</small>What’s next on the turntable?</span>${icon('next', 16)}
      </button>`;
    const polls = `<div class="section-card">
      <div class="section-title"><h3>What’s next on the turntable?</h3></div>
      <p>${3 + Number(!!vote)} votes · ${vote ? 'Tap to change your vote' : 'Choose one album'}</p>
      ${['imaginal-disk', 'donuts', 'souvlaki'].map((key, i) =>
        `<button class="vote" data-action="vote" data-value="${key}" aria-pressed="${vote === key}">
          ${cover(media[key])}<span>${media[key].title}<small>${media[key].credit}</small></span>
          ${vote === key ? icon('check', 18) : ''}<span class="mono">${[1, 2, 0][i] + Number(vote === key)}</span>
        </button>`).join('')}</div>`;
    const members = `<div class="section-card"><div class="section-title"><h3>Members</h3><span class="mono">4 / 15</span></div>${rosterList}</div>`;
    return `<header class="phone-nav circle-nav">
        ${fromFeed ? circleButton('return-app', 'Back to app', 'back') : circleButton('menu', 'Circle options', 'more')}<strong>Culture Stack</strong>
        ${fromFeed ? circleButton('menu', 'Circle options', 'more') : circleButton('tab-members', 'Show members', 'members', '', 21)}
      </header>
      <div class="circle-scroll">
        <div class="circle-top">
          <div><p class="eyebrow">${icon('record', 15)}Music Circle</p><h2>Night Shift</h2></div>
          <button class="solid" data-action="invite">${icon('invite', 17)}Invite</button>
        </div>
        <div class="pulse-hero">
          <div><p class="eyebrow">${icon('wave', 16)}Now listening</p><h3>In Rainbows</h3>
            <p>Radiohead · 2007</p>
            <button data-action="progress" class="solid">${icon('plus', 15)}Update progress</button>
          </div>
          <div class="sleeve"><i class="vinyl"></i>${cover(album)}</div>
        </div>
        <nav class="circle-tabs" aria-label="Circle sections">${tabs}</nav>
        <div class="circle-info">${tab === 'overview' ? overview : tab === 'polls' ? polls : members}</div>
      </div>`;
  }

  function quote(original, inComposer = false) {
    const item = media[original.item];
    const by = people[original.by].name;
    const text = item ? item.title : original.text;
    return `<button type="button" data-action="jump" data-value="${original.id}" class="quote">
      ${item ? cover(item) : ''}<span><strong>${inComposer ? 'Replying to ' + (original.by === 'you' ? 'yourself' : by) : by}</strong>
      <small>${escape(text)}</small></span>
    </button>${inComposer ? circleButton('cancel-reply', 'Cancel reply', 'close', '', 16) : ''}`;
  }

  function reactionBadges(message) {
    const counts = { ...message.reactions };
    if (message.mine) counts[message.mine] = (counts[message.mine] || 0) + 1;
    return Object.entries(counts).map(([key, n]) =>
      `<button class="badge" data-action="react" data-value="${key}" data-target="${message.id}" aria-pressed="${message.mine === key}"
        aria-label="${reactions[key][0]} · ${n} ${n === 1 ? 'reaction' : 'reactions'}" title="${reactions[key][0]}"><span>${reactions[key][1]}</span>${n > 1 ? `<b>${n}</b>` : ''}</button>`
    ).join('');
  }

  function mediaCard(item, number, saved, look) {
    const [type, , glyph] = types[item.type];
    const style = `--art:url('${item.src}');--aspect:${item.aspect}`;
    const printed = look === 'c';
    const save = saved.has(item.key);
    return `<div class="media-card ${item.type}" style="${style}">
      <div class="art-block">${look === 'b' && item.type === 'music' ? '<i class="vinyl"></i>' : ''}${cover(item)}</div>
      <span class="metadata">
        <span class="tag eyebrow">${printed ? `<span class="number">${String(number).padStart(2,'0')}</span>` : icon(glyph, 14)}
          ${type}<i></i>${item.year}</span>
        <strong>${item.title}</strong><small>${item.credit}</small>
      </span>
      <button class="save" data-action="save" data-value="${item.key}" aria-label="${save ? 'Remove from' : 'Add to'} queue · ${item.title}" aria-pressed="${save}">${icon(save ? 'check' : 'plus', 18)}</button>
    </div>`;
  }

  function messageBody(message, context) {
    const { byID, pickNumbers, saved, look } = context;
    const item = media[message.item];
    const original = byID.get(message.reply);
    const order = pickNumbers.get(message.id);
    const label = item ? item.title : message.text;
    return `<div class="bubble ${item ? 'has-media' : 'has-text'}${original ? ' has-quote' : ''}" tabindex="0" role="group"
        aria-label="${people[message.by].name}, ${message.time} PM, ${escape(label)}" aria-haspopup="dialog" data-id="${message.id}">
        ${original ? quote(original) : ''}
        ${item ? mediaCard(item, order, saved, look) : `<div class="message-text" dir="auto">${escape(message.text)}</div>`}
      </div>`;
  }

  function renderMessage(message, context) {
    const badges = reactionBadges(message);
    return `<div class="message${message.item ? ' item-row' : ''}${badges ? ' reacted' : ''}" data-message="${message.id}">
      <span class="reply-hint" aria-hidden="true">${icon('reply', 18)}</span>
      <div class="movable">
        ${messageBody(message, context)}
        <div class="badges">${badges}</div>
      </div>
    </div>`;
  }

  function thread(context) {
    const { messages, look, spoiler, delivery, typing } = context;
    const groups = [];
    for (const message of messages) {
      if (groups.at(-1)?.by !== message.by) groups.push({ by: message.by, items: [] });
      groups.at(-1).items.push(message);
    }
    const latestOwn = messages.findLast(m => m.by === 'you');
    const rows = groups.map(({by, items}) => {
      const mine = by === 'you';
      const time = items[0].time;
      const name = people[by].name;
      const receipt = latestOwn && items.includes(latestOwn);
      return `<article class="group ${mine ? 'mine' : 'theirs'} ${by}${items.some(m => m.item) ? ' with-item' : ''}" aria-label="${name}">
        ${!mine ? avatar(by) : ''}
        <div class="stack">
          <div class="byline"><strong>${name}</strong><time>${time} PM</time></div>
          ${items.map(m => renderMessage(m, context)).join('')}
          ${receipt ? `<button class="receipt" data-action="receipt">${icon('read', 15)}<span>${delivery}</span></button>` : ''}
        </div>
      </article>`;
    }).join('');
    return `<div class="messages${spoiler ? ' spoiler-messages' : ''}">
      ${timeLine(look, spoiler)}
      ${rows}
      <div class="writing" ${typing ? '' : 'hidden'}>${avatar('mira')}<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div><span>Mira is typing</span></div>
    </div>`;
  }

  function action(key, title, glyph, value = '', sub = '') {
    return `<button class="action-row" data-action="${key}" data-value="${value}">${icon(glyph)}
        <span>${title}${sub ? `<small>${sub}</small>` : ''}</span>
        ${['shared', 'tab-members', 'spoilers', 'progress', 'spoiler-warning'].includes(key) ? icon('next', 15) : ''}
      </button>`;
  }

  function sheet(title, body, extra = '') {
    return `<section role="dialog" aria-modal="true" aria-label="${title}" class="sheet ${extra}" tabindex="-1">
      <div class="sheet-top"><i class="grabber"></i>
        <div class="sheet-title"><h2>${title}</h2>${circleButton('dismiss', 'Close', 'close', '', 17)}</div>
      </div>
      ${body}
    </section>`;
  }

  function reactionMenu(message, context) {
    const saved = context.saved.has(message.item);
    const pickerButtons = Object.entries(reactions).map(([key, [name, symbol]]) =>
      `<button data-action="react" data-target="${message.id}" data-value="${key}" aria-pressed="${message.mine === key}" aria-label="${name}" title="${name}">${symbol}</button>`
    ).join('');
    return `<section role="dialog" aria-modal="true" aria-label="React to ${people[message.by].name}" tabindex="-1"
        class="reaction-menu ${message.by === 'you' ? 'mine' : 'theirs'}">
      <div class="reaction-picker" role="group" aria-label="Tapbacks">${pickerButtons}</div>
      <div class="selected-message" inert>${messageBody(message, context)}</div>
      <div class="actions">
        ${action('reply', 'Reply', 'reply', message.id)}
        ${message.item ? action('save', saved ? 'Remove from queue' : 'Add to queue', saved ? 'check' : 'plus', message.item) : ''}
        ${action('copy', message.item ? 'Copy title' : 'Copy text', 'copy', message.id)}
      </div>
    </section>`;
  }

  function menu(onCircle, spoiler, frame, look) {
    return sheet(onCircle ? 'Night Shift' : 'Chat options',
      `<div class="sheet-scroll">
        <div class="actions">
          ${onCircle ? action('tab', 'Open chat', 'bubbles', 'chat') : action('shared', 'Shared in chat', 'layers')}
          ${action('tab-members', 'Circle members', 'members')}
          ${onCircle ? '' : spoiler ? action('safe', 'Back to spoiler-free chat', 'back') :
            action('spoiler-warning', 'Spoiler thread', 'eye', '', 'This chat stays spoiler-free')}
        </div>
        <h3 class="eyebrow">Preview · ${looks[look].name}</h3>
        <div class="preview-options">
          <div class="looks">${lookPicker()}</div>
          <div class="appearance">Liner Notes <div class="themes">${themePicker()}</div></div>
          ${action('replay', 'Replay', 'replay', '', 'See the Circle open into chat')}
          ${look === 'b' ? action('return-app', 'Feed', 'circle', '', 'Feed, Discover and Circle') :
            action('scene', 'Circle access', 'circle', 'feed', 'Try the Feed shortcut')}
          ${!frame ? action('frame', 'Show preview controls', 'phone') : ''}
        </div>
      </div>`, 'menu-sheet');
  }

  function shared(messages) {
    const items = messages.filter(m => m.item);
    return sheet('Shared in chat', `<div class="sheet-scroll"><div class="shared-items">
      ${items.length ? items.slice().reverse().map(m => {
        const item = media[m.item];
        return `<button class="shared-item ${item.type}" data-action="jump" data-value="${m.id}">
          ${cover(item)}<span><span class="tag eyebrow">${types[item.type][0]}</span>
            <strong>${item.title}</strong><small>${people[m.by].name} · ${m.time} PM</small></span>${icon('next', 16)}
        </button>`;
      }).join('') : '<p>Share something from your library to start this collection.</p>'}
      </div><button class="solid wide" data-action="library">${icon('library')}Share from library</button></div>`);
  }

  function librarySheet() {
    const filters = [['all', 'All'], ...Object.entries(types).map(([key, [, label]]) => [key, label])];
    return sheet('Share from library',
      `<label class="search">${icon('search', 18)}<input type="search" aria-label="Search library" placeholder="Search your library" autocomplete="off" spellcheck="false"></label>
        <div class="filters" role="group" aria-label="Category">
          ${filters.map(([id, label]) =>
            `<button data-action="filter" class="${id}" data-value="${id}" aria-pressed="${id === 'all'}">${label}</button>`
          ).join('')}
        </div>
        <div class="library-scroll"><div class="library-grid"></div></div>
        <div class="selection" hidden></div>`, 'library-sheet');
  }

  function libraryGrid(category, query, selected) {
    const titles = library.filter(i => (category === 'all' || i.type === category)
      && `${i.title} ${i.credit} ${i.year}`.toLowerCase().includes(query.trim().toLowerCase()));
    return titles.length ? titles.map(i => `<button data-action="choose" class="tile ${i.type}" data-value="${i.key}" aria-pressed="${selected === i.key}" aria-label="${i.title}, ${i.credit}">
      <span class="tile-art">${cover(i)}<i>${icon('check', 16)}</i></span>
      <strong>${i.title}</strong><small>${i.credit}</small>
      </button>`).join('') :
      `<div class="empty"><strong>No titles found</strong><button data-action="filter" data-value="reset">Clear filters</button></div>`;
  }

  function selection(item) {
    return `${cover(item)}<span><strong>${item.title}</strong><small>${item.credit}</small></span>
      <button data-action="send-item" class="solid">Send ${icon('arrow', 17)}</button>`;
  }

  function detail(message, saved) {
    const item = media[message.item];
    return sheet('Shared by ' + (message.by === 'you' ? 'you' : people[message.by].name), `<div class="sheet-scroll">
      <div class="detail ${item.type}">
        <div class="big-art" style="--art:url('${item.src}')">${cover(item)}</div>
        <div class="tag eyebrow">${icon(types[item.type][2], 15)}${types[item.type][0]}<i></i>${item.year}</div>
        <h3>${item.title}</h3><p>${item.credit}</p>
      </div>
      <div class="detail-buttons">
        <button class="solid" data-action="save" data-value="${item.key}">${saved ? icon('check', 17) + ' In queue' : icon('plus', 17) + ' Add to queue'}</button>
        <button data-action="reply" data-value="${message.id}">${icon('reply', 18)}Reply</button>
      </div></div>`);
  }

  function smallSheet(kind, delivery) {
    const views = {
      receipt: ['Message details', `<div class="read-state">${icon('read', 20)}${delivery}</div>
        ${delivery.startsWith('Read') ? ['mira','theo','june'].map(id =>
          `<div class="member">${avatar(id)}<strong>${people[id].name}</strong><span>Read</span></div>`
        ).join('') : ''}`],
      invite: ['Invite to Night Shift', `<p>4 of 15 spots filled. Invitations are simulated in this preview.</p>
        <button data-action="dismiss" class="solid wide">Done</button>`],
      progress: ['Update progress', `<p>In Rainbows · Radiohead</p>
        <label class="progress-editor">Your progress <output>${people.you.progress}%</output>
          <input id="progress" type="range" min="0" max="100" step="10" value="${people.you.progress}">
        </label><button class="solid wide" data-action="apply-progress">Save progress</button>`],
      'spoiler-warning': ['Spoilers inside', `<p>Members talk freely here. Open this separate thread only if you’re ready for spoilers.</p>
        <button class="solid wide" data-action="spoilers">Show discussion</button>`]
    };
    const [title, body] = views[kind];
    return sheet(title, `<div class="sheet-scroll">${body}</div>`);
  }

  return { avatar, cover, sheet, shell, circle, chatNav, thread, quote, reactionBadges, reactionMenu, menu, shared,
    librarySheet, libraryGrid, selection, detail, smallSheet };
})();
