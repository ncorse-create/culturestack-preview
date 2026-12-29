/* A file://-friendly, in-memory interaction model. No app or network connection. */
(() => {
  'use strict';
  const { looks, scenes, people, media, conversation, icon, reactions } = CircleCatalog;
  const view = CircleViews;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const html = document.documentElement;
  const page = html.dataset.page;
  const params = new URLSearchParams(location.search);
  const valid = (key, choices, fallback) => Object.hasOwn(choices, key) ? key : fallback;
  let look = page === 'index' ? valid(params.get('look'), looks, 'a') : page;
  let theme = params.get('theme') === 'light' ? 'light' : 'dark';
  let frame = params.get('frame') !== '0';
  let scene = valid(params.get('state'), { ...scenes, ...FeedPreview.states }, 'chat');
  let circleTab = 'overview', vote = '', nextID = 0;
  let replayTimer, toastTimer, lastFocus, overlayKind = '', selectedID = '';
  let libraryFilter = 'all', picked = '', demoReply = false;
  // The first frame must already represent the URL, including the floating cover.
  let frozen = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const saved = new Set();
  const channel = messages => ({ messages, draft: '', replying: '', typing: false, delivery: 'Read by 3' });
  const main = channel(conversation.map(m => ({ ...m })));
  const spoilers = channel([
    { id: 's1', by: 'mira', time: '9:32', text: 'Who made it to the end of the record?' },
    { id: 's2', by: 'june', time: '9:38', text: 'Me. I still think Videotape is the perfect closer.' },
    { id: 's3', by: 'you', time: '9:40', text: 'I had to sit in silence for a minute.' }
  ]);
  let current = main;
  const context = () => {
    const byID = new Map(), pickNumbers = new Map();
    for (const message of current.messages) {
      byID.set(message.id, message);
      if (message.item) pickNumbers.set(message.id, pickNumbers.size + 1);
    }
    return { ...current, spoiler: current === spoilers, saved, look, byID, pickNumbers };
  };
  const findMessage = id => current.messages.find(m => m.id === id);
  const motion = (el, frames, duration = 320, easing = 'cubic-bezier(.18,.85,.28,1.12)') => {
    if (el && !reduced.matches && !frozen) return el.animate(frames, { duration, easing });
  };

  $('#prototype').innerHTML = view.shell();
  const screen = $('#screen'), panels = $('#panels'), circlePanel = $('#circlePanel');
  const chatPanel = $('#chatPanel'), thread = $('#thread'), overlay = $('#overlay');
  const draft = $('#draft'), quoteBar = $('#quoteBar'), newest = $('.newest');

  const feed = FeedPreview.create({ saved, present, dismiss, route:setScene, openCircle, navigate,
    sync:syncScene, toast, motion, stopReplay, design:() => look,
    lastMessage:() => {
      const last = main.messages.at(-1);
      return people[last.by].name + ' · ' + (last.item ? media[last.item].title : last.text);
    } });

  function toast(message) {
    clearTimeout(toastTimer);
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('visible');
    toastTimer = setTimeout(() => el.classList.remove('visible'), 1850);
  }

  function setControls(updateURL = true) {
    html.dataset.look = look;
    html.dataset.theme = theme;
    html.dataset.frame = frame ? '1' : '0';
    html.dataset.scene = scene;
    html.dataset.density = current.messages.length === conversation.length && current === main
      ? (current.replying && demoReply ? 'reply' : current.typing ? 'typing' : 'chat') : 'chat';
    $('meta[name="theme-color"]').content = theme === 'dark' ? '#0d0d0f' : '#f5f1e8';
    const design = looks[look];
    document.title = `${design.name} · Buddy Circles · Culture Stack`;
    $('#letter').textContent = 'Look ' + look.toUpperCase();
    $('#lookName').textContent = design.name;
    $('#description').textContent = design.copy;
    for (const [action, value] of Object.entries({ look, theme, scene })) {
      $$(`[data-action="${action}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.value === value));
    }
    $('#showFeed').setAttribute('aria-pressed',feed.active);
    $('#showChat').setAttribute('aria-pressed',!feed.active);
    if (!updateURL) return;
    const url = new URL(location.href);
    if (page === 'index') url.searchParams.set('look', look);
    url.searchParams.set('theme', theme);
    url.searchParams.set('state', scene);
    if (feed.active && feed.demo) url.searchParams.set('cat',feed.category);
    else url.searchParams.delete('cat');
    if (frame) url.searchParams.delete('frame');
    else url.searchParams.set('frame', '0');
    if (url.href !== location.href) history.replaceState(null, '', url);
  }

  function syncScene() {
    scene = feed.active && panels.dataset.open !== 'chat' ? feed.currentScene(overlayKind)
      : panels.dataset.open === 'circle' ? 'circle'
      : ['library', 'reactions'].includes(overlayKind) ? overlayKind
      : current.replying ? 'reply' : current.typing ? 'typing' : 'chat';
    setControls();
  }

  // The desktop phone always lays out at 393 × 852. Only its outer transform scales.
  function resize() {
    const size = Math.max(.64, Math.min(1, (innerHeight - 112) / 872, (innerWidth - 390) / 413));
    html.style.setProperty('--scale', size);
    const viewport = window.visualViewport;
    const keyboard = viewport && viewport.height < innerHeight - 120 && viewport.scale === 1;
    html.style.setProperty('--viewport', keyboard ? `${viewport.height}px` : '100dvh');
    html.classList.toggle('keyboard', !!keyboard);
    if (overlayKind === 'reactions') positionMenu();
  }

  // Native smooth scrolling targets a fixed offset. Keep following the bottom
  // if typing appears mid-scroll, until the reader takes control of the list.
  let followingLatest = false;
  const distanceFromEnd = () => thread.scrollHeight - thread.clientHeight - thread.scrollTop;
  const stopFollowing = () => { followingLatest = false; };
  for (const event of ['pointerdown', 'wheel', 'keydown']) {
    thread.addEventListener(event, stopFollowing, { passive: true });
  }
  function latest(animate = false) {
    followingLatest = animate && !reduced.matches && distanceFromEnd() > 1;
    thread.scrollTo({ top: thread.scrollHeight, behavior: followingLatest ? 'smooth' : 'instant' });
    newest.hidden = true;
    thread.classList.toggle('past-start',thread.scrollTop>8);
  }

  // Scroll only the requested pane. scrollIntoView can also move an ancestor
  // phone frame when the bottom sheet sits over the conversation.
  function reveal(pane, element, center = false, animate = true) {
    if (!element) return;
    if (pane === thread) stopFollowing();
    const root = pane.getBoundingClientRect(), box = element.getBoundingClientRect();
    const scale = root.width / pane.offsetWidth;
    const delta = center ? (box.top + box.bottom - root.top - root.bottom) / 2
      : box.top < root.top ? box.top - root.top - 6
      : box.bottom > root.bottom ? box.bottom - root.bottom + 10 : 0;
    if (delta) pane.scrollBy({ top: delta / scale, behavior: animate && !reduced.matches ? 'smooth' : 'instant' });
  }

  function atEnd() {
    return followingLatest || distanceFromEnd() < 28;
  }

  function renderCircle(keepScroll = false) {
    const top = keepScroll ? $('.circle-scroll')?.scrollTop || 0 : 0;
    circlePanel.innerHTML = view.circle(circleTab, main.messages.length + spoilers.messages.length, vote, feed.connected);
    $('.circle-scroll').scrollTop = top;
  }

  function paintCover(immediate = false) {
    if (look !== 'b') return;
    const item = media[current.messages.findLast(m => m.item)?.item || 'in-rainbows'];
    const backdrop = $('#ambience');
    if (backdrop.dataset.art === item.key) return;
    const fresh = new Image();
    fresh.alt = '';
    fresh.src = item.src;
    backdrop.dataset.art = item.key;
    if (!backdrop.childElementCount || immediate) {
      backdrop.replaceChildren(fresh);
      return;
    }
    // Crossfade two static blurs. No filter values change while the thread moves.
    fresh.decode().catch(() => {}).then(() => {
      if (backdrop.dataset.art !== item.key) return;
      const old = [...backdrop.children];
      backdrop.append(fresh);
      const fade = motion(fresh, [{ opacity: 0 }, { opacity: 1 }], 500, 'ease-out');
      if (fade) fade.finished.then(() => old.forEach(el => el.remove()));
      else backdrop.replaceChildren(fresh);
    });
  }

  function renderThread(pin = true) {
    const top = thread.scrollTop;
    thread.innerHTML = view.thread(context());
    if (pin) latest();
    else thread.scrollTop = top;
  }

  function renderQuote() {
    const message = findMessage(current.replying);
    quoteBar.hidden = !message;
    quoteBar.innerHTML = message ? view.quote(message, true) : '';
  }

  function updateDraft() {
    current.draft = draft.value;
    draft.style.height = '1px';
    draft.style.height = `${Math.min(88, Math.max(22, draft.scrollHeight))}px`;
    $('.send').disabled = !draft.value.trim();
  }

  function renderChat() {
    $('#chatNav').innerHTML = view.chatNav(look, current === spoilers);
    draft.value = current.draft;
    draft.placeholder = current === spoilers ? 'Message with spoilers' : look === 'c' ? 'Write a note' : 'Message the circle';
    updateDraft();
    renderQuote();
    paintCover(true);
    renderThread();
  }

  function navigate(to) {
    const showingChat = to === 'chat';
    panels.dataset.open = to;
    chatPanel.inert = !showingChat;
    circlePanel.inert = to !== 'circle';
    $('#feedPanel').inert = to !== 'feed';
    if (!showingChat) draft.blur();
  }

  function openCircle(tab = 'overview') {
    dismiss(false);
    current = main;
    circleTab = tab;
    renderCircle();
    navigate('circle');
    syncScene();
  }

  function openChat() {
    dismiss(false);
    current = main;
    renderChat();
    navigate('chat');
    syncScene();
  }

  function stopReplay() {
    clearTimeout(replayTimer);
    panels.classList.remove('replaying');
  }

  function replay() {
    stopReplay();
    feed.exit();
    feed.setTyping(main.typing);
    openCircle();
    panels.classList.add('replaying');
    replayTimer = setTimeout(() => {
      panels.classList.remove('replaying');
      openChat();
    }, reduced.matches ? 700 : 1450);
  }

  function changeLook(next) {
    if (next === look) return;
    if (page !== 'index') {
      const url = new URL(`look-${next}.html`, location.href);
      url.searchParams.set('theme', theme);
      url.searchParams.set('state', scene);
      if (feed.active && feed.demo) url.searchParams.set('cat',feed.category);
      if (!frame) url.searchParams.set('frame', '0');
      location.assign(url);
      return;
    }
    look = next;
    feed.changeDesign();
    syncScene();
    if (panels.dataset.open === 'circle') renderCircle(true);
    renderChat();
    if (overlayKind === 'reactions') reactMenu(selectedID, false);
    else if (overlayKind === 'menu') dismiss();
    motion($('#lookName'), [{ opacity: .45, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }]);
    motion(thread, [{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]);
  }

  function present(kind, markup, animate = true) {
    if (!overlayKind) lastFocus = document.activeElement;
    overlayKind = kind;
    overlay.dataset.kind = kind;
    overlay.style.pointerEvents = '';
    overlay.innerHTML = `<div class="scrim" data-action="dismiss"></div>${markup}`;
    overlay.hidden = false;
    panels.inert = true;
    const dialog = $('[role="dialog"]', overlay);
    dialog.focus({ preventScroll: true });
    if (animate) {
      motion($('.scrim'), [{ opacity: 0 }, { opacity: 1 }], 210, 'ease-out');
      if (kind !== 'reactions') motion(dialog, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], 405, 'cubic-bezier(.18,.84,.21,1.015)');
    }
  }

  function dismiss(animate = true) {
    if (!overlayKind) return;
    const kind = overlayKind;
    overlayKind = '';
    panels.inert = false;
    const dialog = $('[role="dialog"]', overlay);
    const finish = () => {
      if (overlayKind || !overlay.contains(dialog)) return;
      overlay.hidden = true;
      overlay.replaceChildren();
      overlay.style.pointerEvents = '';
    };
    if (lastFocus?.isConnected && lastFocus !== draft && !lastFocus.closest('[inert]')) lastFocus.focus({ preventScroll: true });
    const out = animate && motion(dialog, [
      { opacity: 1, transform: 'none' },
      kind === 'reactions' ? { opacity: 0, transform: 'scale(.94)' } : { opacity: 1, transform: 'translateY(103%)' }
    ], kind === 'reactions' ? 135 : 240, 'cubic-bezier(.3,0,.65,1)');
    if (out) {
      overlay.style.pointerEvents = 'none';
      motion($('.scrim'), [{ opacity: 1 }, { opacity: 0 }], kind === 'reactions' ? 135 : 240, 'ease-in');
      out.finished.then(finish);
    } else finish();
    if (['library','reactions','circle-sheet','join','start','friends'].includes(kind)) syncScene();
  }

  function positionMenu() {
    const menu = $('.reaction-menu');
    const anchor = $(`.bubble[data-id="${selectedID}"]`, thread);
    if (!menu || !anchor) return;
    const bounds = screen.getBoundingClientRect();
    const scale = bounds.width / screen.offsetWidth;
    const rect = anchor.getBoundingClientRect();
    const offset = $('.selected-message', menu).offsetTop;
    const desired = (rect.top - bounds.top) / scale - offset;
    const safeY = Math.min(64, screen.clientHeight * .12);
    const maxTop = screen.clientHeight - menu.offsetHeight - 35;
    menu.style.top = `${Math.max(safeY, Math.min(desired, maxTop))}px`;
    const left = (rect.left - bounds.left) / scale;
    const right = (bounds.right - rect.right) / scale;
    const mine = menu.classList.contains('mine');
    const side = mine ? right : left;
    menu.style.setProperty('--indent', `${Math.max(0, Math.min(side - 16, screen.clientWidth - menu.offsetWidth - 32))}px`);
  }

  function reactMenu(id, animate = true) {
    const message = findMessage(id);
    if (!message) return;
    selectedID = id;
    present('reactions', view.reactionMenu(message, context()), animate);
    positionMenu();
    syncScene();
    if (animate) {
      motion($('.reaction-picker'), [{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }]);
      motion($('.reaction-menu .actions'), [{ transform: 'translateY(-10px) scale(.95)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240);
      motion($('.selected-message'), [{ transform: 'scale(.97)' }, { transform: 'none' }]);
    }
  }

  function toggleReaction(id, key) {
    const message = findMessage(id);
    if (!message) return;
    const active = message.mine !== key;
    message.mine = active ? key : '';
    dismiss();
    const row = $(`[data-message="${id}"]`, thread);
    const badges = $('.badges', row);
    badges.innerHTML = view.reactionBadges(message);
    row.classList.toggle('reacted', !!badges.children.length);
    const label = reactions[key][0];
    $('#announcer').textContent = `${active ? 'Added' : 'Removed'} ${label} reaction`;
    if (key === 'spin' && active) toast('On repeat');
    motion($(`[data-value="${key}"]`, badges), [
      { transform: 'scale(.35)' }, { transform: 'scale(1.16)', offset: .6 }, { transform: 'scale(1)' }
    ], 360);
  }

  function saveItem(key) {
    const add = !saved.has(key);
    if (add) saved.add(key);
    else saved.delete(key);
    $$(`.save[data-value="${key}"]`, thread).forEach(button => {
      button.setAttribute('aria-pressed', add);
      button.setAttribute('aria-label', `${add ? 'Remove from' : 'Add to'} queue · ${media[key].title}`);
      button.innerHTML = icon(add ? 'check' : 'plus', 18);
      motion(button, [{ transform: 'scale(.7)' }, { transform: 'scale(1)' }]);
    });
    dismiss();
    toast(add ? 'Added to your queue' : 'Removed from your queue');
  }

  function openLibrary(animate = true) {
    picked = '';
    libraryFilter = 'all';
    present('library', view.librarySheet(), animate);
    refreshLibrary();
    syncScene();
  }

  function refreshLibrary() {
    const query = $('.search input').value;
    $('.library-grid').innerHTML = view.libraryGrid(libraryFilter, query, picked);
    $$('.filters button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.value === libraryFilter));
    $('.library-scroll').scrollTop = 0;
  }

  function chooseItem(key) {
    picked = picked === key ? '' : key;
    const box = $('.selection');
    $$('.tile').forEach(t => t.setAttribute('aria-pressed', t.dataset.value === picked));
    box.hidden = !picked;
    box.innerHTML = picked ? view.selection(media[picked]) : '';
    if (picked) {
      motion(box, [{ opacity: .3, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 240);
      reveal($('.library-scroll'), $(`.tile[data-value="${picked}"]`));
    }
  }

  function jump(id) {
    dismiss();
    const bubble = $(`.bubble[data-id="${id}"]`, thread);
    if (!bubble) return;
    reveal(thread, bubble, true);
    motion(bubble, [{ opacity: 1 }, { opacity: .55 }, { opacity: 1 }], 650, 'ease-in-out');
  }

  // Preserve the last visible message's position as the composer changes size.
  // The scroll offset is settled first, then only a transform animates.
  function moveList(previousTop) {
    const delta = thread.scrollTop - previousTop;
    if (Math.abs(delta) > 1 && Math.abs(delta) < 155) {
      motion($('.messages', thread), [
        { transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }
      ], 310, 'cubic-bezier(.21,.78,.19,1)');
    }
  }

  function reply(id, focus = true) {
    dismiss();
    const pin = atEnd();
    const previousTop = thread.scrollTop;
    current.replying = id;
    renderQuote();
    syncScene();
    if (pin) {
      latest();
      moveList(previousTop);
    }
    if (focus) draft.focus({ preventScroll: true });
    if (id) motion(quoteBar, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
  }

  function showTyping(value, animate = false) {
    const wasAtEnd = atEnd();
    current.typing = value;
    if (current === main) feed.setTyping(value);
    const indicator = $('.writing', thread);
    indicator.hidden = !value;
    if (value && animate) motion(indicator, [{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
    if (wasAtEnd) latest(animate);
  }

  function clearTimers(room) {
    clearTimeout(room.deliveredTimer);
    clearTimeout(room.readTimer);
    clearTimeout(room.typingTimer);
  }

  function simulateReceipt(room) {
    // Timers only start after an actual send. URL scenes never auto-advance.
    const update = (label, typing) => {
      room.delivery = label;
      room.typing = typing;
      if (room !== current) {
        if (room === main) feed.setTyping(typing);
        return;
      }
      $('.receipt span', thread).textContent = label;
      showTyping(typing, true);
    };
    room.deliveredTimer = setTimeout(() => update('Delivered', false), 460);
    room.readTimer = setTimeout(() => update('Read by 3', true), 1320);
    room.typingTimer = setTimeout(() => update('Read by 3', false), 4600);
  }

  function send(item) {
    const text = draft.value.trim();
    if (!item && !text) return;
    const previousTop = thread.scrollTop;
    dismiss();
    clearTimers(current);
    const id = 'new-' + (++nextID);
    current.messages.push({
      id, by: 'you', time: '9:41', reply: current.replying,
      ...(item ? { item } : { text })
    });
    current.replying = '';
    $('#toast').classList.remove('visible');
    current.delivery = 'Sending…';
    current.typing = false;
    if (current === main) feed.setTyping(false);
    if (!item) draft.value = '';
    updateDraft();
    renderQuote();
    syncScene();
    renderThread();
    moveList(previousTop);
    if (item) paintCover();
    motion($(`[data-message="${id}"] .bubble`, thread), [
      { transform: 'translateY(14px) scale(.92)', opacity: .4 },
      { transform: 'none', opacity: 1 }
    ], 340);
    $('#announcer').textContent = item ? `Shared ${media[item].title}` : 'Message sent';
    simulateReceipt(current);
  }

  function setScene(next, initial = false) {
    frozen = initial;
    stopReplay();
    dismiss(false);
    draft.blur();
    current = main;
    clearTimers(current);
    current.delivery = 'Read by 3';
    current.replying = next === 'reply' ? 'game' : '';
    current.typing = next === 'typing';
    const sample = findMessage('repeat');
    if (demoReply) delete sample.reply;
    demoReply = next === 'reply';
    if (demoReply) sample.reply = 'walk';
    scene = next;
    if (Object.hasOwn(FeedPreview.states,next)) {
      feed.showScene(next, initial ? params.get('cat') : feed.category);
      frozen = false;
      return;
    }
    feed.exit();
    setControls(!initial);
    circleTab = 'overview';
    renderCircle();
    renderChat();
    navigate(next === 'circle' ? 'circle' : 'chat');
    if (next === 'library') openLibrary(!initial);
    if (next === 'reactions') reactMenu('game', !initial);
    if (next === 'typing') showTyping(true, !initial);
    if (next === 'reply') {
      if (current.messages.at(-1) !== sample) reveal(thread, $('.bubble[data-id="repeat"]', thread), false, false);
      motion(quoteBar, [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
    }
    frozen = false;
  }

  function openChannel(room) {
    dismiss();
    current = room;
    renderChat();
    syncScene();
    motion(thread, [{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
  }

  function goBack() {
    if (overlayKind) dismiss();
    else if (current === spoilers) openChannel(main);
    else openCircle(circleTab);
  }

  function toggleFrame() {
    frame = !frame;
    dismiss(false);
    setControls();
    resize();
    latest();
  }

  async function copyMessage(id) {
    const message = findMessage(id);
    const text = message.item ? media[message.item].title : message.text;
    dismiss(false);
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied');
    } catch {
      // Older file viewers can still copy a temporary, user-selected text field.
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.className = 'sr-only';
      screen.append(temp);
      temp.select();
      const copied = document.execCommand('copy');
      temp.remove();
      toast(copied ? 'Copied' : 'Clipboard unavailable');
    }
  }

  function mobileControls(open) {
    html.classList.toggle('show-controls', open);
    $('#mobileControls').setAttribute('aria-expanded',open);
    $('#mobileControls').innerHTML = icon(open ? 'close' : 'controls',18);
    $('#mobileControls').setAttribute('aria-label',open ? 'Close preview controls' : 'Preview controls');
    if (open) motion($('#guide'),[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],220);
  }

  const commands = {
    controls: () => mobileControls(!html.classList.contains('show-controls')),
    look: changeLook,
    theme: value => { theme = value; setControls(); },
    scene: value => setScene(value),
    frame: toggleFrame,
    'return-app': feed.returnApp,
    replay,
    tab: value => {
      if (value === 'chat') return openChat();
      if (panels.dataset.open !== 'circle') return openCircle(value);
      dismiss();
      circleTab = value;
      renderCircle(true);
      motion($('.circle-info'), [{ transform: 'translateY(5px)', opacity: .6 }, { transform: 'none', opacity: 1 }]);
    },
    'tab-members': () => commands.tab('members'),
    vote: value => { vote = value; renderCircle(true); },
    'apply-progress': () => {
      const percent = Number($('#progress').value);
      people.you.progress = percent;
      people.you.track = ['Starting soon', '15 Step', 'Bodysnatchers', 'Nude', 'Weird Fishes / Arpeggi', 'All I Need', 'Faust Arp', 'Reckoner', 'House of Cards', 'Jigsaw Falling Into Place', 'Videotape'][percent / 10];
      dismiss();
      renderCircle(true);
    },
    shared: () => present('shared', view.shared(current.messages)),
    menu: () => {
      present('menu', view.menu(panels.dataset.open === 'circle', current === spoilers, frame, look));
      setControls(false);
    },
    spoilers: () => openChannel(spoilers),
    safe: () => openChannel(main),
    dismiss: () => dismiss(),
    back: goBack,
    newest: () => latest(true),
    react: (key, button) => toggleReaction(button.dataset.target, key),
    reply: id => reply(id),
    'cancel-reply': () => reply('', false),
    copy: copyMessage,
    jump,
    save: saveItem,
    library: () => openLibrary(),
    filter: value => {
      libraryFilter = value === 'reset' ? 'all' : value;
      if (value === 'reset') $('.search input').value = '';
      refreshLibrary();
    },
    choose: chooseItem,
    'send-item': () => { if (picked) send(picked); }
  };

  // A phone can dispatch a compatibility click where a held finger lifts,
  // after the reaction layer has already appeared underneath it.
  let ignoreReleaseClick = false;
  document.addEventListener('pointerdown', () => { ignoreReleaseClick = false; }, true);
  document.addEventListener('click', event => {
    if (ignoreReleaseClick && event.detail) {
      event.preventDefault();
      event.stopImmediatePropagation();
      ignoreReleaseClick = false;
    }
  }, true);

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const { action, value } = button.dataset;
    if (action === 'replay' || (action === 'scene' && !button.closest('.preview-tabs'))) mobileControls(false);
    stopReplay();
    if (commands[action]) commands[action](value, button);
    else present(action, view.smallSheet(action, current.delivery));
  });

  document.addEventListener('input', event => {
    if (event.target === draft) {
      const pin = atEnd();
      updateDraft();
      if (pin) latest();
    } else if (event.target.matches('.search input')) refreshLibrary();
    else if (event.target.id === 'progress') $('output').textContent = event.target.value + '%';
  });

  $('#sendForm').addEventListener('submit', event => {
    event.preventDefault();
    send();
  });
  $('.send').addEventListener('pointerdown', e => e.preventDefault());
  draft.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      stopReplay();
      if (html.classList.contains('show-controls')) mobileControls(false);
      else if (feed.cancelEdit()) return;
      else if (overlayKind) dismiss();
      else if (current.replying) reply('', false);
      else if (!frame) toggleFrame();
      else if (panels.dataset.open === 'chat') goBack();
      return;
    }
    if (event.key === 'Tab' && overlayKind && screen.contains(document.activeElement)) {
      const focusable = $$('button:not([disabled]),input,[tabindex="0"]', overlay)
        .filter(b => !b.closest('[inert]') && b.getClientRects().length);
      const target = event.shiftKey ? focusable.at(-1) : focusable[0];
      if (document.activeElement === (event.shiftKey ? focusable[0] : focusable.at(-1)) ||
          (event.shiftKey && document.activeElement.matches('[role=dialog]'))) {
        event.preventDefault();
        target?.focus();
      }
    }
    if (event.target.matches('.bubble') && ['Enter', ' ', 'ContextMenu'].includes(event.key)) {
      event.preventDefault();
      reactMenu(event.target.dataset.id);
    }
  });

  // Pointer capture keeps a horizontal drag attached to the message. Vertical
  // pans stay native, including when a finger starts on a poster or text.
  let gesture, lastTap, singleTapTimer;
  function finishGesture(cancelled = true) {
    if (!gesture) return;
    const { holder, hint, timer, id, dx, dragging, bubble, pointerId } = gesture;
    gesture = null;
    clearTimeout(timer);
    if (bubble.hasPointerCapture(pointerId)) bubble.releasePointerCapture(pointerId);
    holder.classList.remove('dragging');
    holder.style.transform = '';
    hint.style.opacity = '';
    hint.style.transform = '';
    if (!cancelled && dragging && Math.abs(dx) >= 44) reply(id);
  }

  thread.addEventListener('pointerdown', event => {
    const bubble = event.target.closest('.bubble');
    if (!bubble || event.target.closest('button') || event.button !== 0 || !event.isPrimary) return;
    finishGesture();
    const holder = bubble.parentElement;
    const id = bubble.dataset.id;
    const pointerId = event.pointerId;
    gesture = {
      id, bubble, holder, pointerId, hint: $('.reply-hint', holder.parentElement),
      x: event.clientX, y: event.clientY, dx: 0,
      scale: screen.getBoundingClientRect().width / screen.offsetWidth,
      timer: setTimeout(() => {
        ignoreReleaseClick = true;
        finishGesture();
        lastTap = null;
        clearTimeout(singleTapTimer);
        reactMenu(id);
      }, 430)
    };
    bubble.setPointerCapture(pointerId);
  });
  thread.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const g = gesture;
    g.dx = (event.clientX - g.x) / g.scale;
    const dy = (event.clientY - g.y) / g.scale;
    if (Math.max(Math.abs(g.dx), Math.abs(dy)) < 7 && !g.dragging) return;
    clearTimeout(g.timer);
    if (!g.dragging && Math.abs(dy) > Math.abs(g.dx)) return finishGesture();
    g.dragging = true;
    g.holder.classList.add('dragging');
    const distance = Math.min(78, Math.abs(g.dx) > 48 ? 48 + (Math.abs(g.dx) - 48) * .25 : Math.abs(g.dx));
    g.holder.style.transform = `translate3d(${Math.sign(g.dx) * distance}px,0,0)`;
    g.hint.style.opacity = Math.min(1, distance / 44);
    g.hint.style.transform = `scale(${distance >= 44 ? 1 : .78})`;
    g.hint.classList.toggle('reverse', g.dx < 0);
  });
  thread.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const { dragging, id } = gesture;
    finishGesture(false);
    if (dragging) return;
    const now = performance.now();
    if (lastTap?.id === id && now - lastTap.time < 300) {
      clearTimeout(singleTapTimer);
      lastTap = null;
      toggleReaction(id, 'heart');
    } else {
      lastTap = { id, time: now };
      clearTimeout(singleTapTimer);
      const message = findMessage(id);
      if (message?.item) singleTapTimer = setTimeout(() => {
        if (!overlayKind && panels.dataset.open === 'chat' && findMessage(id)) {
          present('detail', view.detail(message, saved.has(message.item)));
        }
      }, 305);
    }
  });
  thread.addEventListener('pointercancel', () => finishGesture());
  thread.addEventListener('contextmenu', e => {
    const bubble = e.target.closest('.bubble');
    if (!bubble) return;
    e.preventDefault();
    finishGesture();
    ignoreReleaseClick = true;
    if (!overlayKind) reactMenu(bubble.dataset.id);
  });
  thread.addEventListener('scroll', () => {
    thread.classList.toggle('past-start',thread.scrollTop>8);
    const remaining = distanceFromEnd();
    if (remaining <= 1) stopFollowing();
    newest.hidden = followingLatest || remaining < 140;
  }, { passive: true });

  let pull;
  overlay.addEventListener('pointerdown', event => {
    const top = event.target.closest('.sheet-top');
    if (!top || event.target.closest('button')) return;
    const element = top.closest('.sheet');
    top.setPointerCapture(event.pointerId);
    pull = { start: event.clientY, element, dy: 0, scale: element.getBoundingClientRect().width / element.offsetWidth };
  });
  overlay.addEventListener('pointermove', event => {
    if (!pull) return;
    pull.dy = Math.max(0, (event.clientY - pull.start) / pull.scale);
    pull.element.style.transform = `translateY(${pull.dy}px)`;
  });
  const releaseSheet = () => {
    if (!pull) return;
    const { element, dy } = pull;
    pull = null;
    element.style.transform = '';
    if (dy > 75) dismiss();
    else motion(element, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }]);
  };
  overlay.addEventListener('pointerup', releaseSheet);
  overlay.addEventListener('pointercancel', releaseSheet);

  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', () => {
    resize();
    if (document.activeElement === draft) {
      latest();
      window.scrollTo(0, 0);
    }
  });
  window.addEventListener('blur', () => finishGesture());
  resize();
  setScene(scene, true);
  document.fonts.ready.then(() => {
    if (!html.classList.contains('ready')) {
      latest();
      if (overlayKind === 'reactions') positionMenu();
      html.classList.add('ready');
    }
  });
})();
