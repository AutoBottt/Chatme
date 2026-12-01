/*
  ChatMe
  ------
  A small messaging app UI built with plain HTML, CSS and JavaScript.
  No frameworks and no build step:

    index.html     the page skeleton
    css/style.css  colours, layout, dark mode
    js/app.js      this file: data, rendering and events

  The contacts are simulated: they "read" your message, show a typing
  indicator and answer with a canned reply. Everything you do is saved in
  localStorage, so a refresh keeps your chats.
*/

(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  small helpers
   * ------------------------------------------------------------------ */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const isMobile = () => window.matchMedia('(max-width: 800px)').matches;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const linkify = (s) =>
    s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');

  // Material-style icon paths, drawn at 24x24
  const ICONS = {
    search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    send: 'M2.01 21 23 12 2.01 3 2 10l15 2-15 2z',
    mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
    attach: 'M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 0 0 5 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z',
    emoji: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z',
    newchat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 10h-4v4h-2v-4H7v-2h4V6h2v4h4v2z',
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    moon: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
    sun: 'M6.76 4.84 4.96 3.05 3.55 4.46l1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7 1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91 1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z',
    check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    doneall: 'M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41 6 19l1.41-1.41L1.83 12 .41 13.41z',
    close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    down: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
    lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    copy: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
    reply: 'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
    photo: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
    user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    refresh: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'
  };

  const svg = (name, size = 24) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

  // fill every element that carries a data-icon attribute
  const paintIcons = (root = document) =>
    $$('[data-icon]', root).forEach((el) => { el.innerHTML = svg(el.dataset.icon); });


  /* ------------------------------------------------------------------ *
   *  data: contacts, replies, seed conversations
   * ------------------------------------------------------------------ */

  const STORE_KEY = 'chatme.v1';
  const PALETTE = ['#8e44ad', '#2980b9', '#16a085', '#d35400', '#c0392b', '#2c3e50', '#d63384', '#5b6ee1'];

  const GREETINGS = ['Hey! 👋', 'Hello hello!', 'Heyyy, what\'s up?', 'Hi! Good to hear from you 😊', 'Oh hey!'];
  const HOW_ARE_YOU = ['Doing good, you?', 'All good here. Busy day though 😅', 'Can\'t complain! How about you?', 'Pretty good, thanks for asking 🙂'];
  const THANKS = ['Anytime!', 'No problem 😊', 'Of course!', 'Always happy to help 🙌'];
  const BYE = ['Okay, talk later! 👋', 'Bye bye, take care!', 'Good night 🌙', 'Catch you later!'];
  const QUESTIONS = ['Hmm, let me think and get back to you.', 'Good question 🤔 I\'ll check.', 'Honestly not sure yet. What do you think?', 'Yes, I think so!', 'Probably. Let\'s see how the day goes.'];
  const PHOTO_REPLIES = ['Nice pic! 😍', 'Wow, that looks great!', 'Haha love this 😂', 'Where was this taken?'];
  const GENERIC = ['Haha okay 😄', 'Sounds good to me!', 'Tell me more?', 'Okay, noted 👍', 'Wait, really?', 'Lol exactly'];

  function seed() {
    const now = Date.now();
    let n = 0;
    const m = (from, text, ago, sender) => ({
      id: 's' + (n++), from, type: 'text', text, ts: now - ago,
      status: from === 'me' ? 'read' : undefined, sender
    });
    const chat = (o) => Object.assign({
      id: uid(), isGroup: false, online: false, lastSeen: now - 2 * HOUR, unread: 0, messages: []
    }, o);

    return [
      chat({
        name: 'Simran Kaur', about: 'Coffee first, then everything else ☕', color: PALETTE[0],
        online: true, unread: 2,
        replies: ['Haha okay 😄', 'Give me ten minutes and I\'ll call you', 'Yes yes, I saw that 👀', 'Perfect, see you there!', 'Lol exactly', 'Let me check and tell you'],
        messages: [
          m('them', 'Did you finish the slides for Thursday?', 27 * HOUR),
          m('me', 'Almost! Just fixing the last chart', 26 * HOUR + 50 * MIN),
          m('them', 'Nice. Send them over when you\'re done 🙌', 26 * HOUR + 45 * MIN),
          m('me', 'Sent! Let me know if anything looks off', 20 * HOUR),
          m('them', 'Looks great, honestly better than I expected 😄', 19 * HOUR + 30 * MIN),
          m('them', 'Also, lunch at 1? A new place opened near the office', 35 * MIN),
          m('them', 'They have really good rajma chawal apparently 😋', 34 * MIN)
        ]
      }),
      chat({
        name: 'Weekend Plan 🏕️', about: 'Priya, Karan, Aarav', color: PALETTE[2], isGroup: true,
        members: ['Priya', 'Karan', 'Aarav'], unread: 3,
        replies: ['Haha same 😂', 'Yes let\'s do it!', 'I\'ll confirm by evening', 'Okay noted 👍', 'Can someone share the location?', 'Count me in 🙌'],
        messages: [
          m('them', 'Okay people, are we really doing the camping trip this weekend?', 2 * DAY + 3 * HOUR, 'Priya'),
          m('them', 'I\'m in. Already packed my sleeping bag 😂', 2 * DAY + 2 * HOUR + 50 * MIN, 'Karan'),
          m('them', 'Who is bringing the tent? Mine has a hole 💀', 2 * DAY + 2 * HOUR + 40 * MIN, 'Aarav'),
          m('me', 'I\'ll bring the big tent. Karan, you handle the speaker', 2 * DAY + 2 * HOUR + 30 * MIN),
          m('them', 'On it 🎶', 2 * DAY + 2 * HOUR + 28 * MIN, 'Karan'),
          m('them', 'Perfect. I\'ll make a list and share it here', 2 * DAY + 2 * HOUR, 'Priya'),
          m('them', '📝 Food, tent, power bank, torch, first aid, speaker. Add anything I missed!', 80 * MIN, 'Priya'),
          m('them', 'Add marshmallows. Non negotiable 🔥', 75 * MIN, 'Aarav'),
          m('them', 'Seconded', 74 * MIN, 'Karan')
        ]
      }),
      chat({
        name: 'Mom', about: 'Busy', color: PALETTE[4], unread: 1, lastSeen: now - 40 * MIN,
        replies: ['Okay beta, take care 🙂', 'Did you eat properly?', 'Call me when you are free', 'Don\'t stay up too late', 'Good, good. God bless you', 'Wear a jacket, it is cold!'],
        messages: [
          m('them', 'Good morning beta ☀️ Did you have breakfast?', 3 * HOUR),
          m('me', 'Good morning Mom! Yes, had parathas 😄', 2 * HOUR + 50 * MIN),
          m('them', 'Good. Don\'t skip lunch, work can wait', 2 * HOUR + 45 * MIN),
          m('them', 'And call me in the evening, your aunt is visiting', 2 * HOUR + 44 * MIN)
        ]
      }),
      chat({
        name: 'Aarav Mehta', about: 'Available', color: PALETTE[1], online: true,
        replies: ['Bro 😂', 'Arre same', 'Okay bet', 'I\'m in, just tell me the time', 'Let\'s gooo', 'Not today yaar, work is crazy', 'Send me the details'],
        messages: [
          m('them', 'Bro did you see the match last night??', 5 * HOUR),
          m('me', 'Bro yes!! That last over was unreal', 4 * HOUR + 50 * MIN),
          m('them', 'I couldn\'t breathe 😭😭', 4 * HOUR + 45 * MIN),
          m('me', 'We are watching the next one together, no excuses', 4 * HOUR + 40 * MIN),
          m('them', 'Deal. Your place, I\'ll bring snacks 🍿', 4 * HOUR + 30 * MIN)
        ]
      }),
      chat({
        name: 'Karan Verma', about: 'Hustling', color: PALETTE[3], lastSeen: now - 20 * HOUR,
        replies: ['Sure, will do', 'Haha legend', 'Give me some time, in a meeting', 'Done ✅', 'Let me look into it'],
        messages: [
          m('me', 'Bro, can you share the notes from yesterday?', 3 * DAY),
          m('them', 'Sure, uploading to drive tonight', 3 * DAY - 10 * MIN),
          m('them', 'Done ✅ check your mail', 3 * DAY - 6 * HOUR),
          m('me', 'Legend, thanks!', 3 * DAY - 6 * HOUR - 5 * MIN)
        ]
      })
    ];
  }


  /* ------------------------------------------------------------------ *
   *  state
   * ------------------------------------------------------------------ */

  const state = load();
  let activeId = null;
  let filter = 'all';
  let query = '';
  let replyingTo = null;
  let menuItems = [];

  const typing = {};     // chatId -> how many replies are pending
  const typingWho = {};  // chatId -> who is typing (for groups)
  const drafts = {};     // chatId -> unsent text

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && Array.isArray(s.chats)) {
          // a reload can interrupt a pending "delivered -> read" animation
          s.chats.forEach((c) => c.messages.forEach((msg) => { if (msg.from === 'me') msg.status = 'read'; }));
          return s;
        }
      }
    } catch (e) { /* corrupted storage, start fresh */ }
    return {
      me: { name: 'You', about: 'Hey there! I am using ChatMe.' },
      theme: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      chats: seed()
    };
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('Storage is full, so recent photos may not be saved.');
    }
  }

  const find = (id) => state.chats.find((c) => c.id === id);
  const active = () => find(activeId);
  const lastMsg = (c) => c.messages[c.messages.length - 1];
  const lastTs = (c) => (lastMsg(c) ? lastMsg(c).ts : 0);
  const isTyping = (id) => (typing[id] || 0) > 0;


  /* ------------------------------------------------------------------ *
   *  formatting
   * ------------------------------------------------------------------ */

  const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

  function dayLabel(ts) {
    const now = Date.now();
    if (sameDay(ts, now)) return 'Today';
    if (sameDay(ts, now - DAY)) return 'Yesterday';
    const d = new Date(ts);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: sameYear ? undefined : 'numeric' });
  }

  function listTime(ts) {
    const now = Date.now();
    if (sameDay(ts, now)) return clock(ts);
    if (sameDay(ts, now - DAY)) return 'Yesterday';
    if (now - ts < 6 * DAY) return new Date(ts).toLocaleDateString([], { weekday: 'long' });
    return new Date(ts).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function lastSeenText(ts) {
    const now = Date.now();
    if (sameDay(ts, now)) return 'today at ' + clock(ts);
    if (sameDay(ts, now - DAY)) return 'yesterday at ' + clock(ts);
    return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' });
  }

  const previewText = (m) => (m.type === 'image' ? '📷 Photo' : m.text);

  function initials(name) {
    const letters = name.replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).filter(Boolean);
    if (!letters.length) return '?';
    return (letters[0][0] + (letters.length > 1 ? letters[1][0] : '')).toUpperCase();
  }

  const hashOf = (s) => Array.from(s).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const colorFor = (name) => PALETTE[hashOf(name) % PALETTE.length];
  const senderColor = (name) => `hsl(${hashOf(name) % 360} 65% var(--sender-l))`;

  const avatar = (name, color, size) =>
    `<div class="avatar" style="width:${size}px;height:${size}px;background:${color};font-size:${Math.round(size * 0.38)}px">${esc(initials(name))}</div>`;


  /* ------------------------------------------------------------------ *
   *  rendering
   * ------------------------------------------------------------------ */

  const ticks = (status) =>
    `<span class="tick ${status}">${svg(status === 'sent' ? 'check' : 'doneall', 16)}</span>`;

  function renderMe() {
    $('#meBtn').innerHTML = avatar(state.me.name, '#5b6ee1', 40);
    $('#meBtn').title = state.me.name;
  }

  function renderTheme() {
    document.documentElement.dataset.theme = state.theme;
    $('#themeBtn').innerHTML = svg(state.theme === 'dark' ? 'sun' : 'moon');
    $('#themeColor').content = state.theme === 'dark' ? '#202c33' : '#008069';
  }

  function renderList() {
    const q = query.trim().toLowerCase();
    let chats = [...state.chats].sort((a, b) => lastTs(b) - lastTs(a));

    if (filter === 'unread') chats = chats.filter((c) => c.unread > 0);
    if (filter === 'groups') chats = chats.filter((c) => c.isGroup);
    if (q) {
      // match on the contact's name or on any text message in the chat
      chats = chats.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.messages.some((m) => m.type === 'text' && m.text.toLowerCase().includes(q))
      );
    }

    const list = $('#chatList');
    if (!chats.length) {
      list.innerHTML = `<li class="list-empty">${q ? `No chats or messages found for "${esc(query)}"` : 'Nothing here yet.'}</li>`;
      return;
    }

    list.innerHTML = chats.map((c) => {
      const last = lastMsg(c);
      let preview = '';
      if (isTyping(c.id)) {
        const who = c.isGroup && typingWho[c.id] ? typingWho[c.id] + ': ' : '';
        preview = `<span class="ptext green">${esc(who)}typing…</span>`;
      } else if (last) {
        const tick = last.from === 'me' ? ticks(last.status) : '';
        const who = c.isGroup && last.from === 'them' ? esc(last.sender) + ': ' : '';
        preview = `${tick}<span class="ptext">${who}${esc(previewText(last))}</span>`;
      }
      return `
        <li class="chat-item ${c.id === activeId ? 'active' : ''}" data-id="${c.id}">
          ${avatar(c.name, c.color, 49)}
          <div class="chat-info">
            <div class="line">
              <span class="name">${esc(c.name)}</span>
              <span class="time ${c.unread ? 'unread' : ''}">${last ? listTime(last.ts) : ''}</span>
            </div>
            <div class="line">
              <span class="preview">${preview}</span>
              ${c.unread ? `<span class="badge">${c.unread}</span>` : ''}
            </div>
          </div>
        </li>`;
    }).join('');
  }

  function subtitle(c) {
    if (isTyping(c.id)) return { text: c.isGroup && typingWho[c.id] ? `${typingWho[c.id]} is typing…` : 'typing…', green: true };
    if (c.isGroup) return { text: [...c.members, 'You'].join(', ') };
    if (c.online) return { text: 'online' };
    return { text: 'last seen ' + lastSeenText(c.lastSeen) };
  }

  function renderHeader() {
    const c = active();
    if (!c) return;
    const sub = subtitle(c);
    $('#chatHeaderInfo').innerHTML = `
      ${avatar(c.name, c.color, 40)}
      <div class="chat-titles">
        <div class="title">${esc(c.name)}</div>
        <div class="subtitle ${sub.green ? 'green' : ''}">${esc(sub.text)}</div>
      </div>`;
  }

  function bubbleHTML(m, c, first) {
    const out = m.from === 'me';
    const sender = c.isGroup && !out && first
      ? `<div class="sender" style="color:${senderColor(m.sender)}">${esc(m.sender)}</div>` : '';
    const quote = m.replyTo
      ? `<div class="quote"><b>${esc(m.replyTo.name)}</b><span>${esc(m.replyTo.text)}</span></div>` : '';
    const body = m.type === 'image'
      ? `<img class="msg-img" src="${m.src}" alt="Photo"${m.w ? ` width="${m.w}" height="${m.h}"` : ''}>`
      : `<span class="text">${linkify(esc(m.text))}</span><span class="spacer"></span>`;

    return `
      <div class="row ${out ? 'out' : 'in'} ${first ? 'first' : ''}" data-id="${m.id}">
        <div class="bubble ${m.type === 'image' ? 'has-img' : ''}">
          ${sender}${quote}${body}
          <span class="meta">${clock(m.ts)}${out ? ticks(m.status) : ''}</span>
          <button class="chev" data-act="menu" aria-label="Message options">${svg('down', 18)}</button>
        </div>
      </div>`;
  }

  function renderMessages(forceScroll) {
    const c = active();
    if (!c) return;
    const box = $('#messages');
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;

    let html = `<div class="notice"><span>🔒 Messages are saved only in this browser. Contacts in this demo reply automatically.</span></div>`;
    let lastDay = '';
    let prev = null;

    c.messages.forEach((m) => {
      const day = new Date(m.ts).toDateString();
      if (day !== lastDay) {
        html += `<div class="day"><span>${dayLabel(m.ts)}</span></div>`;
        lastDay = day;
        prev = null;
      }
      const first = !prev || prev.from !== m.from || prev.sender !== m.sender;
      html += bubbleHTML(m, c, first);
      prev = m;
    });

    if (isTyping(c.id)) {
      const first = !prev || prev.from !== 'them';
      html += `<div class="row in ${first ? 'first' : ''}"><div class="bubble typing-bubble"><i></i><i></i><i></i></div></div>`;
    }

    box.innerHTML = html;
    const stick = forceScroll || nearBottom;
    if (stick) box.scrollTop = box.scrollHeight;

    // photos can finish loading after we scrolled, so scroll again once they do
    if (stick) {
      $$('.msg-img', box).forEach((img) => {
        if (!img.complete) img.addEventListener('load', () => { box.scrollTop = box.scrollHeight; }, { once: true });
      });
    }
  }

  function renderReplyBar() {
    const bar = $('#replyBar');
    if (!replyingTo) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    bar.innerHTML = `
      <div class="quote"><b>${esc(replyingTo.name)}</b><span>${esc(replyingTo.text)}</span></div>
      <button class="icon-btn" data-act="cancel-reply" aria-label="Cancel reply">${svg('close')}</button>`;
  }

  function renderSendButton() {
    const hasText = $('#input').value.trim().length > 0;
    $('#sendBtn').innerHTML = svg(hasText ? 'send' : 'mic');
    $('#sendBtn').dataset.mode = hasText ? 'send' : 'mic';
  }

  function updateTitle() {
    const total = state.chats.reduce((sum, c) => sum + c.unread, 0);
    document.title = total ? `(${total}) ChatMe` : 'ChatMe';
  }

  function refresh({ list = true, header = true, messages = true, force = false } = {}) {
    if (list) renderList();
    if (activeId) {
      if (header) renderHeader();
      if (messages) renderMessages(force);
    }
    updateTitle();
  }


  /* ------------------------------------------------------------------ *
   *  opening / closing chats
   * ------------------------------------------------------------------ */

  function openChat(id) {
    if (!find(id)) return;
    if (activeId) drafts[activeId] = $('#input').value;

    activeId = id;
    const c = active();
    c.unread = 0;
    replyingTo = null;

    $('#emptyState').hidden = true;
    $('#chatView').hidden = false;
    $('#app').classList.add('chat-open');
    closeEmoji();

    const input = $('#input');
    input.value = drafts[id] || '';
    autosize();
    renderSendButton();
    renderReplyBar();

    refresh({ force: true });
    save();
    if (!isMobile()) input.focus();
  }

  function closeChat() {
    if (activeId) drafts[activeId] = $('#input').value;
    activeId = null;
    $('#app').classList.remove('chat-open');
    $('#chatView').hidden = true;
    $('#emptyState').hidden = false;
    closeEmoji();
    renderList();
  }


  /* ------------------------------------------------------------------ *
   *  sending, receiving and the fake "other side"
   * ------------------------------------------------------------------ */

  function sendMessage(part) {
    const c = active();
    if (!c) return;

    const msg = Object.assign({ id: uid(), from: 'me', type: 'text', text: '', ts: Date.now(), status: 'sent' }, part);
    if (replyingTo) {
      msg.replyTo = replyingTo;
      replyingTo = null;
      renderReplyBar();
    }

    c.messages.push(msg);
    c.unread = 0;
    save();
    refresh({ force: true });
    simulateReply(c.id, msg);
  }

  function setStatus(chatId, msgId, status) {
    const c = find(chatId);
    const msg = c && c.messages.find((x) => x.id === msgId);
    if (!msg) return;
    msg.status = status;
    save();
    refresh({ header: false });
  }

  function setTyping(chatId, on, who) {
    typing[chatId] = Math.max(0, (typing[chatId] || 0) + (on ? 1 : -1));
    if (on) typingWho[chatId] = who;
    const c = find(chatId);
    if (c && !c.isGroup) c.online = true;
    refresh({ force: false });
  }

  function buildReply(c, msg) {
    const t = (msg.text || '').toLowerCase();
    if (msg.type === 'image') return pick(PHOTO_REPLIES);
    if (/\b(hi+|hello+|hey+|hola|namaste)\b/.test(t)) return pick(GREETINGS);
    if (/how are you|how r u|kaise ho|what'?s up|wassup/.test(t)) return pick(HOW_ARE_YOU);
    if (/thank|thanks|thx|shukriya/.test(t)) return pick(THANKS);
    if (/\b(bye|gn|good night|ttyl|see you)\b/.test(t)) return pick(BYE);
    if (/\?\s*$/.test(t)) return pick(QUESTIONS);
    return pick(c.replies && c.replies.length ? c.replies : GENERIC);
  }

  function simulateReply(chatId, msg) {
    const c = find(chatId);
    const text = buildReply(c, msg);
    const who = c.isGroup ? pick(c.members) : c.name;
    const later = (ms, fn) => setTimeout(() => { if (find(chatId)) fn(); }, ms);

    const readAt = 1200;
    const typeFor = Math.min(4200, 1000 + text.length * 45);

    later(450, () => setStatus(chatId, msg.id, 'delivered'));
    later(readAt, () => { setStatus(chatId, msg.id, 'read'); setTyping(chatId, true, who); });
    later(readAt + typeFor, () => { setTyping(chatId, false); receive(chatId, text, who); });
  }

  function receive(chatId, text, who) {
    const c = find(chatId);
    if (!c) return;
    c.messages.push({ id: uid(), from: 'them', type: 'text', text, ts: Date.now(), sender: who });
    c.lastSeen = Date.now();

    const looking = chatId === activeId && !document.hidden;
    if (!looking) {
      c.unread += 1;
      toast(`${c.isGroup ? who + ' in ' + c.name : c.name}: ${text}`);
    }
    save();
    refresh();
  }

  function deleteMessage(id) {
    const c = active();
    if (!c) return;
    c.messages = c.messages.filter((m) => m.id !== id);
    save();
    refresh();
  }


  /* ------------------------------------------------------------------ *
   *  chat management
   * ------------------------------------------------------------------ */

  function addChat(name, about) {
    const c = {
      id: uid(), name, about: about || 'Hey there! I am using ChatMe.', color: colorFor(name + Date.now()),
      isGroup: false, online: true, lastSeen: Date.now(), unread: 0, messages: [], replies: GENERIC
    };
    state.chats.push(c);
    save();
    openChat(c.id);
  }

  function clearChat() {
    const c = active();
    c.messages = [];
    save();
    refresh({ force: true });
    toast('Chat cleared');
  }

  function deleteChat() {
    const id = activeId;
    state.chats = state.chats.filter((c) => c.id !== id);
    delete drafts[id];
    save();
    closeChat();
    toast('Chat deleted');
  }

  function resetDemo() {
    localStorage.removeItem(STORE_KEY);
    location.reload();
  }


  /* ------------------------------------------------------------------ *
   *  popup menu, modal, toast, lightbox
   * ------------------------------------------------------------------ */

  function openMenu(anchor, items, { up = false } = {}) {
    const menu = $('#popMenu');
    menuItems = items;
    menu.innerHTML = items.map((it, i) =>
      `<button class="menu-item ${it.danger ? 'danger' : ''}" data-i="${i}">${it.icon ? svg(it.icon, 18) : ''}<span>${it.label}</span></button>`
    ).join('');
    menu.hidden = false;

    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    let left = r.right - w;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    let top = up ? r.top - h - 8 : r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = r.top - h - 4;
    if (top < 8) top = 8;
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function closeMenu() {
    $('#popMenu').hidden = true;
    menuItems = [];
  }

  function showModal({ title, html, ok = 'OK', cancel = 'Cancel', danger = false, onOk }) {
    const el = $('#modal');
    el.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <h3>${esc(title)}</h3>
        <div class="modal-body">${html}</div>
        <div class="modal-actions">
          ${cancel ? `<button class="btn ghost" data-m="cancel">${cancel}</button>` : ''}
          <button class="btn ${danger ? 'danger' : 'primary'}" data-m="ok">${ok}</button>
        </div>
      </div>`;
    el.hidden = false;

    const confirm = () => { if (!onOk || onOk(el) !== false) closeModal(); };
    el.onclick = (e) => {
      const btn = e.target.closest('[data-m]');
      if (e.target === el || (btn && btn.dataset.m === 'cancel')) closeModal();
      else if (btn && btn.dataset.m === 'ok') confirm();
    };
    el.onkeydown = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); confirm(); } };

    const firstInput = $('input', el);
    if (firstInput) { firstInput.focus(); firstInput.select(); }
  }

  function closeModal() {
    const el = $('#modal');
    el.hidden = true;
    el.innerHTML = '';
  }

  const confirmBox = (title, text, ok, onOk) => showModal({ title, html: `<p>${text}</p>`, ok, danger: true, onOk });

  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function openLightbox(src) {
    const box = $('#lightbox');
    box.innerHTML = `<img src="${src}" alt="Photo">`;
    box.hidden = false;
  }


  /* ------------------------------------------------------------------ *
   *  modals the app uses
   * ------------------------------------------------------------------ */

  function newChatModal() {
    showModal({
      title: 'New chat',
      ok: 'Start chat',
      html: `
        <label for="ncName">Contact name</label>
        <input id="ncName" maxlength="30" placeholder="e.g. Riya Sharma" autocomplete="off">
        <label for="ncAbout">About (optional)</label>
        <input id="ncAbout" maxlength="60" placeholder="Hey there! I am using ChatMe." autocomplete="off">`,
      onOk: (el) => {
        const name = $('#ncName', el).value.trim();
        if (!name) { $('#ncName', el).classList.add('bad'); $('#ncName', el).focus(); return false; }
        addChat(name, $('#ncAbout', el).value.trim());
      }
    });
  }

  function profileModal() {
    showModal({
      title: 'Your profile',
      ok: 'Save',
      html: `
        <label for="pfName">Your name</label>
        <input id="pfName" maxlength="30" value="${esc(state.me.name)}" autocomplete="off">
        <label for="pfAbout">About</label>
        <input id="pfAbout" maxlength="80" value="${esc(state.me.about)}" autocomplete="off">`,
      onOk: (el) => {
        const name = $('#pfName', el).value.trim();
        if (!name) { $('#pfName', el).classList.add('bad'); return false; }
        state.me.name = name;
        state.me.about = $('#pfAbout', el).value.trim();
        save();
        renderMe();
        toast('Profile updated');
      }
    });
  }

  function aboutModal() {
    showModal({
      title: 'About ChatMe',
      ok: 'Close',
      cancel: '',
      html: `<p>ChatMe is a small messaging app built with plain HTML, CSS and JavaScript.</p>
             <p style="margin-top:10px">Chats are simulated and saved in your browser, so nothing is sent to a server.</p>`
    });
  }

  function mainMenu() {
    openMenu($('#menuBtn'), [
      { label: 'New chat', icon: 'newchat', action: newChatModal },
      { label: 'Profile', icon: 'user', action: profileModal },
      { label: 'About ChatMe', icon: 'info', action: aboutModal },
      { label: 'Reset demo data', icon: 'refresh', danger: true,
        action: () => confirmBox('Reset demo data?', 'This removes all your chats and brings back the sample ones.', 'Reset', resetDemo) }
    ]);
  }

  function chatMenu() {
    openMenu($('#chatMenuBtn'), [
      { label: 'Close chat', icon: 'close', action: closeChat },
      { label: 'Clear chat', icon: 'trash', action: () => confirmBox('Clear this chat?', 'All messages in this chat will be removed.', 'Clear', clearChat) },
      { label: 'Delete chat', icon: 'trash', danger: true, action: () => confirmBox('Delete this chat?', 'The chat and its messages will be removed from your list.', 'Delete', deleteChat) }
    ]);
  }

  function attachMenu() {
    openMenu($('#attachBtn'), [
      { label: 'Photo', icon: 'photo', action: () => $('#fileInput').click() }
    ], { up: true });
  }

  function messageMenu(rowEl, anchor) {
    const c = active();
    const m = c.messages.find((x) => x.id === rowEl.dataset.id);
    if (!m) return;
    const items = [{
      label: 'Reply', icon: 'reply',
      action: () => {
        replyingTo = {
          name: m.from === 'me' ? 'You' : (c.isGroup ? m.sender : c.name),
          text: previewText(m)
        };
        renderReplyBar();
        $('#input').focus();
      }
    }];
    if (m.type === 'text') {
      items.push({
        label: 'Copy', icon: 'copy',
        action: () => {
          if (navigator.clipboard) navigator.clipboard.writeText(m.text).then(() => toast('Copied'), () => toast('Could not copy'));
        }
      });
    }
    items.push({ label: 'Delete', icon: 'trash', danger: true, action: () => deleteMessage(m.id) });
    openMenu(anchor, items);
  }


  /* ------------------------------------------------------------------ *
   *  emoji panel
   * ------------------------------------------------------------------ */

  const EMOJI = {
    '😀': '😀 😃 😄 😁 😆 😅 😂 🤣 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 😎 🤓 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🤭 🤫 😶 😐 😑 😬 🙄 😯 😴 🤤 😷 🤒 🤕 🤢 🤮 🥴 😵',
    '👍': '👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 👋 🤚 ✋ 👏 🙌 🤝 🙏 💪 🫶 ✍️ 👀 🧠 🫡',
    '❤️': '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 🔥 ✨ 🎉 🎊 💯 ⭐ 🌟 💫',
    '🍕': '☕ 🍕 🍔 🍟 🍿 🍩 🍪 🎂 🍎 🍉 🍺 🎵 🎮 ⚽ 🏏 🚗 ✈️ 🏕️ ⛰️ 🌧️ ☀️ 🌙 📷 📱 💻 🎁 🏆 📝 🔔'
  };
  let emojiTab = '😀';

  function renderEmoji() {
    const panel = $('#emojiPanel');
    panel.innerHTML = `
      <div class="emoji-tabs">
        ${Object.keys(EMOJI).map((k) => `<button class="${k === emojiTab ? 'active' : ''}" data-tab="${k}" aria-label="Emoji category">${k}</button>`).join('')}
      </div>
      <div class="emoji-grid">
        ${EMOJI[emojiTab].split(' ').map((e) => `<button data-emoji="${e}">${e}</button>`).join('')}
      </div>`;
  }

  function toggleEmoji() {
    const panel = $('#emojiPanel');
    panel.hidden = !panel.hidden;
    $('#emojiBtn').classList.toggle('active', !panel.hidden);
    if (!panel.hidden) renderEmoji();
    const box = $('#messages');
    box.scrollTop = box.scrollHeight;
  }

  function closeEmoji() {
    $('#emojiPanel').hidden = true;
    $('#emojiBtn').classList.remove('active');
  }

  function insertAtCursor(text) {
    const input = $('#input');
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    input.selectionStart = input.selectionEnd = start + text.length;
    input.focus();
    autosize();
    renderSendButton();
  }


  /* ------------------------------------------------------------------ *
   *  composer + photos
   * ------------------------------------------------------------------ */

  function autosize() {
    const input = $('#input');
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  }

  function submitText() {
    const input = $('#input');
    const text = input.value.trim();
    if (!text) { toast('Voice messages are not available in this demo'); return; }
    input.value = '';
    drafts[activeId] = '';
    autosize();
    renderSendButton();
    closeEmoji();
    sendMessage({ type: 'text', text });
  }

  // shrink big photos so they fit in localStorage
  function shrinkImage(file, maxSide) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({ src: canvas.toDataURL('image/jpeg', 0.72), w: canvas.width, h: canvas.height });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }


  /* ------------------------------------------------------------------ *
   *  events
   * ------------------------------------------------------------------ */

  function bindEvents() {
    // chat list
    $('#chatList').addEventListener('click', (e) => {
      const item = e.target.closest('.chat-item');
      if (item) openChat(item.dataset.id);
    });

    $('#searchInput').addEventListener('input', (e) => { query = e.target.value; renderList(); });

    $('#filters').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      filter = chip.dataset.filter;
      $$('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderList();
    });

    // header buttons
    $('#newChatBtn').addEventListener('click', newChatModal);
    $('#meBtn').addEventListener('click', profileModal);
    $('#menuBtn').addEventListener('click', (e) => { e.stopPropagation(); mainMenu(); });
    $('#themeBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      renderTheme();
      save();
    });
    $('#chatMenuBtn').addEventListener('click', (e) => { e.stopPropagation(); chatMenu(); });
    $('#backBtn').addEventListener('click', closeChat);

    // composer
    $('#sendBtn').addEventListener('click', submitText);
    $('#emojiBtn').addEventListener('click', toggleEmoji);
    $('#attachBtn').addEventListener('click', (e) => { e.stopPropagation(); attachMenu(); });

    const input = $('#input');
    input.addEventListener('input', () => { autosize(); renderSendButton(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitText(); }
    });

    $('#emojiPanel').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      const emoji = e.target.closest('[data-emoji]');
      if (tab) { emojiTab = tab.dataset.tab; renderEmoji(); }
      if (emoji) insertAtCursor(emoji.dataset.emoji);
    });

    $('#replyBar').addEventListener('click', (e) => {
      if (e.target.closest('[data-act="cancel-reply"]')) { replyingTo = null; renderReplyBar(); }
    });

    $('#fileInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file || !file.type.startsWith('image/')) return;
      try {
        const photo = await shrinkImage(file, 900);
        sendMessage({ type: 'image', src: photo.src, w: photo.w, h: photo.h });
      } catch (err) {
        toast('Could not read that image');
      }
    });

    // messages: options chevron + photo zoom
    $('#messages').addEventListener('click', (e) => {
      const chev = e.target.closest('[data-act="menu"]');
      if (chev) { e.stopPropagation(); messageMenu(chev.closest('.row'), chev); return; }
      const img = e.target.closest('.msg-img');
      if (img) openLightbox(img.src);
    });

    // popup menu
    $('#popMenu').addEventListener('click', (e) => {
      const btn = e.target.closest('.menu-item');
      if (!btn) return;
      const item = menuItems[Number(btn.dataset.i)];
      closeMenu();
      if (item) item.action();
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#popMenu')) closeMenu(); });

    $('#lightbox').addEventListener('click', () => { $('#lightbox').hidden = true; });

    // Escape closes the top-most thing
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('#lightbox').hidden) $('#lightbox').hidden = true;
      else if (!$('#modal').hidden) closeModal();
      else if (!$('#popMenu').hidden) closeMenu();
      else if (!$('#emojiPanel').hidden) closeEmoji();
      else if (replyingTo) { replyingTo = null; renderReplyBar(); }
      else if (activeId) closeChat();
    });

    // keep the clock-based labels (Today / Yesterday) fresh
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && activeId) { const c = active(); c.unread = 0; refresh(); save(); }
    });
  }


  /* ------------------------------------------------------------------ *
   *  start
   * ------------------------------------------------------------------ */

  function init() {
    paintIcons();
    renderTheme();
    renderMe();
    renderSendButton();
    renderList();
    updateTitle();
    bindEvents();
  }

  init();
})();
