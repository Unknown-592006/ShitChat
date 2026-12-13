const STORAGE_KEY = 'status_app_state_v2';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('status_world_sync_v2') : null;

const SCENIC_TEMPLATES = [
  {
    title: 'Rooftop Sunset Lounge',
    tag: 'Golden Hour • Safe Scenic Card',
    bg1: '#ff7eb3',
    bg2: '#6366f1',
    accent: '#fde047',
    icon: '🌅'
  },
  {
    title: 'Neon Rain Cafe Corner',
    tag: 'Cozy Drink & Window View',
    bg1: '#22d3ee',
    bg2: '#9333ea',
    accent: '#f472b6',
    icon: '☕'
  },
  {
    title: 'Starlit Harbor Walk',
    tag: 'Night Breeze & City Lights',
    bg1: '#1e1b4b',
    bg2: '#db2777',
    accent: '#67e8f9',
    icon: '🌃'
  },
  {
    title: 'Botanical Glasshouse',
    tag: 'Lush Greens & Soft Light',
    bg1: '#10b981',
    bg2: '#0284c7',
    accent: '#fef08a',
    icon: '🌿'
  }
];

const DEFAULT_CHARACTERS = [
  {
    id: 'char-kael',
    userId: 'ST-1002',
    name: 'Kael',
    avatar: '🎧',
    mood: 'Testing synth beats',
    style: 'laid-back studio producer',
    isPersona: true
  },
  {
    id: 'char-mika',
    userId: 'ST-1003',
    name: 'Mika',
    avatar: '🌸',
    mood: 'Matcha & sketchbooks',
    style: 'warm illustrator and cafe hopper',
    isPersona: true
  },
  {
    id: 'char-ren',
    userId: 'ST-1004',
    name: 'Ren',
    avatar: '⚡',
    mood: 'Night drive playlists',
    style: 'curious night-owl photographer',
    isPersona: true
  }
];

const DEFAULT_STATE = {
  account: {
    ign: 'PlayerOne',
    userId: 'ST-1001',
    avatar: '😎',
    bio: 'Hanging out in the Status world with unlimited chats.',
    status: 'Online & vibing'
  },
  registeredUsers: [
    { userId: 'ST-1001', ign: 'PlayerOne', avatar: '😎', bio: 'Hanging out in the Status world.', status: 'Online & vibing', isPersona: false },
    { userId: 'ST-1002', ign: 'Kael', avatar: '🎧', bio: 'Synth beats & late night sessions.', status: 'Testing synth beats', isPersona: true },
    { userId: 'ST-1003', ign: 'Mika', avatar: '🌸', bio: 'Sketching & iced matcha runs.', status: 'Matcha & sketchbooks', isPersona: true },
    { userId: 'ST-1004', ign: 'Ren', avatar: '⚡', bio: 'Capturing city lights after dark.', status: 'Night drive playlists', isPersona: true }
  ],
  followingIds: ['ST-1002', 'ST-1003', 'ST-1004'],
  characters: DEFAULT_CHARACTERS,
  activeChatId: 'char-kael',
  world: {
    name: 'Aether District',
    weather: 'Warm pink dusk & soft breeze',
    spot: 'Skyline Cafe'
  },
  posts: [
    {
      id: 'p1',
      authorId: 'ST-1003',
      author: 'Mika',
      avatar: '🌸',
      time: 'Just now',
      text: 'Found a quiet corner table with pastel lights. Ask me for a pic if you want to see the view!',
      likes: 4,
      likedByUser: false
    },
    {
      id: 'p2',
      authorId: 'ST-1002',
      author: 'Kael',
      avatar: '🎧',
      time: '5m ago',
      text: 'Unlimited chat mode feels so smooth. Drop a message whenever you are around.',
      likes: 6,
      likedByUser: false
    }
  ],
  messages: {
    'char-kael': [
      {
        id: 'm1',
        sender: 'peer',
        text: 'Hey! Welcome to Status. Ask me anything or say "send a pic" and I will share a scenic snapshot.',
        time: 'Now',
        photo: null
      }
    ],
    'char-mika': [
      {
        id: 'm2',
        sender: 'peer',
        text: 'Hi there! How is your day going in your world?',
        time: 'Now',
        photo: null
      }
    ],
    'char-ren': [
      {
        id: 'm3',
        sender: 'peer',
        text: 'Night lights are already glowing out here. Want to chat or grab a photo card?',
        time: 'Now',
        photo: null
      }
    ]
  },
  gallery: []
};

function cloneDefaultState() {
  return typeof structuredClone === 'function'
    ? structuredClone(DEFAULT_STATE)
    : JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function loadState() {
  const fallback = cloneDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      account: { ...fallback.account, ...(parsed.account || {}) },
      world: { ...fallback.world, ...(parsed.world || {}) }
    };
  } catch {
    return fallback;
  }
}

let state = loadState();

function saveState(broadcast = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Storage save issue:', e);
  }
  if (broadcast && channel) {
    channel.postMessage({ type: 'STATE_SYNC', state });
  }
}

function syncAccountIntoDirectory() {
  const idx = state.registeredUsers.findIndex((u) => u.userId === state.account.userId);
  const entry = {
    userId: state.account.userId,
    ign: state.account.ign,
    avatar: state.account.avatar,
    bio: state.account.bio,
    status: state.account.status,
    isPersona: false
  };
  if (idx >= 0) {
    state.registeredUsers[idx] = entry;
  } else {
    state.registeredUsers.unshift(entry);
  }
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPhotoCardSVG(photo) {
  return `
    <div class="photo-card">
      <svg width="250" height="148" viewBox="0 0 250 148" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g_${photo.id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${photo.bg1}" />
            <stop offset="100%" stop-color="${photo.bg2}" />
          </linearGradient>
        </defs>
        <rect width="250" height="148" fill="url(#g_${photo.id})" />
        <circle cx="195" cy="42" r="24" fill="${photo.accent}" opacity="0.85" />
        <circle cx="52" cy="118" r="38" fill="#ffffff" opacity="0.12" />
        <text x="18" y="34" fill="#ffffff" font-size="14" font-weight="bold" font-family="sans-serif">${photo.icon} ${escapeHTML(photo.title)}</text>
        <text x="18" y="128" fill="#ffffff" font-size="11" opacity="0.9" font-family="sans-serif">${escapeHTML(photo.tag)}</text>
      </svg>
      <div class="photo-caption">📸 Sent by ${escapeHTML(photo.senderName)} • ${escapeHTML(photo.title)}</div>
    </div>
  `;
}

function getAllChatTargets() {
  const charTargets = state.characters.map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    avatar: c.avatar,
    mood: c.mood,
    style: c.style,
    isPersona: true
  }));

  const followedUserTargets = state.registeredUsers
    .filter((u) => !u.isPersona && u.userId !== state.account.userId && state.followingIds.includes(u.userId))
    .map((u) => ({
      id: `user-${u.userId}`,
      userId: u.userId,
      name: u.ign,
      avatar: u.avatar,
      mood: u.status,
      style: 'connected player',
      isPersona: false
    }));

  return [...charTargets, ...followedUserTargets];
}

function renderHeaderAndAccount() {
  document.getElementById('headerAvatar').textContent = state.account.avatar;
  document.getElementById('headerIgn').textContent = state.account.ign;
  document.getElementById('headerStatusText').textContent = state.account.status;
  document.getElementById('bannerIgn').textContent = state.account.ign;
  document.getElementById('bannerUserId').textContent = `ID: ${state.account.userId}`;
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(tabId)?.classList.add('active');
  document.querySelector(`.nav-btn[data-tab="${tabId}"]`)?.classList.add('active');
}

function openChatWithTarget(targetId) {
  const targets = getAllChatTargets();
  const exists = targets.some((t) => t.id === targetId);
  state.activeChatId = exists ? targetId : (targets[0] ? targets[0].id : '');
  if (state.activeChatId && !state.messages[state.activeChatId]) {
    state.messages[state.activeChatId] = [];
  }
  saveState();
  switchTab('chatsTab');
  renderChats();
}

function renderPersonas() {
  const strip = document.getElementById('personaStrip');
  strip.innerHTML = '';
  const targets = getAllChatTargets();
  targets.forEach((t) => {
    const card = document.createElement('div');
    card.className = 'persona-card';
    card.innerHTML = `
      <div class="avatar-ring">${escapeHTML(t.avatar)}</div>
      <div class="persona-name">${escapeHTML(t.name)}</div>
      <div class="persona-mood">${escapeHTML(t.mood)}</div>
    `;
    card.addEventListener('click', () => openChatWithTarget(t.id));
    strip.appendChild(card);
  });
}

function renderFeed() {
  const feedList = document.getElementById('feedList');
  feedList.innerHTML = '';

  state.posts.forEach((post) => {
    const card = document.createElement('article');
    card.className = 'post-card';
    card.innerHTML = `
      <div class="post-header">
        <div class="post-author-wrap">
          <div class="post-avatar">${escapeHTML(post.avatar)}</div>
          <div>
            <div class="post-author-name">${escapeHTML(post.author)} <span class="id-tag">${escapeHTML(post.authorId || 'ST-0000')}</span></div>
            <div class="post-meta">${escapeHTML(post.time)} • ${escapeHTML(state.world.name)}</div>
          </div>
        </div>
      </div>
      <div class="post-text">${escapeHTML(post.text)}</div>
      <div class="post-actions">
        <button type="button" class="action-chip ${post.likedByUser ? 'liked' : ''}" data-like-id="${post.id}">
          <span>${post.likedByUser ? '💖' : '🤍'}</span>
          <span>${post.likes}</span>
        </button>
      </div>
    `;

    card.querySelector('[data-like-id]').addEventListener('click', () => {
      post.likedByUser = !post.likedByUser;
      post.likes += post.likedByUser ? 1 : -1;
      saveState();
      renderFeed();
    });

    feedList.appendChild(card);
  });
}

function renderConnectDirectory() {
  const query = (document.getElementById('connectSearchInput').value || '').trim().toLowerCase();
  const list = document.getElementById('connectDirectoryList');
  list.innerHTML = '';

  const candidates = state.registeredUsers.filter((u) => {
    if (u.userId === state.account.userId) return false;
    if (!query) return true;
    return u.ign.toLowerCase().includes(query) || u.userId.toLowerCase().includes(query);
  });

  if (candidates.length === 0) {
    list.innerHTML = `<p style="font-size: 0.85rem; color: var(--text-muted);">No matching User ID or IGN found. Try logging in with another ID in a second tab!</p>`;
    return;
  }

  candidates.forEach((u) => {
    const isFollowing = state.followingIds.includes(u.userId);
    const chatTargetId = u.isPersona
      ? (state.characters.find((c) => c.userId === u.userId)?.id || `user-${u.userId}`)
      : `user-${u.userId}`;

    const row = document.createElement('div');
    row.className = 'user-directory-item';
    row.innerHTML = `
      <div>
        <div style="font-weight: 700; font-size: 0.92rem;">
          ${escapeHTML(u.avatar)} ${escapeHTML(u.ign)}
          <span class="id-tag">${escapeHTML(u.userId)}</span>
        </div>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHTML(u.status)} — ${escapeHTML(u.bio)}</div>
      </div>
      <div class="item-btns">
        <button type="button" class="btn-follow ${isFollowing ? 'following' : ''}" data-follow-id="${escapeHTML(u.userId)}">
          ${isFollowing ? 'Following' : 'Follow'}
        </button>
        <button type="button" class="btn-secondary" data-chat-target="${escapeHTML(chatTargetId)}">Chat</button>
      </div>
    `;

    row.querySelector('[data-follow-id]').addEventListener('click', () => {
      if (state.followingIds.includes(u.userId)) {
        state.followingIds = state.followingIds.filter((id) => id !== u.userId);
      } else {
        state.followingIds.push(u.userId);
      }
      saveState();
      renderConnectDirectory();
      renderPersonas();
      renderChats();
    });

    row.querySelector('[data-chat-target]').addEventListener('click', () => {
      if (!state.followingIds.includes(u.userId)) {
        state.followingIds.push(u.userId);
      }
      saveState();
      openChatWithTarget(chatTargetId);
    });

    list.appendChild(row);
  });
}

function renderChats() {
  const targets = getAllChatTargets();
  if (!targets.some((t) => t.id === state.activeChatId) && targets.length > 0) {
    state.activeChatId = targets[0].id;
  }

  const pillsWrap = document.getElementById('chatThreadPills');
  pillsWrap.innerHTML = '';

  targets.forEach((t) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `thread-pill ${t.id === state.activeChatId ? 'active' : ''}`;
    pill.textContent = `${t.avatar} ${t.name} (${t.userId})`;
    pill.addEventListener('click', () => {
      state.activeChatId = t.id;
      saveState();
      renderChats();
    });
    pillsWrap.appendChild(pill);
  });

  const chatBox = document.getElementById('chatBox');
  const thread = state.messages[state.activeChatId] || [];
  chatBox.innerHTML = '';

  if (thread.length === 0) {
    chatBox.innerHTML = `<p style="font-size: 0.84rem; color: var(--text-muted); text-align: center; margin-top: 20px;">Start chatting with unlimited messages—zero cooldowns or limits.</p>`;
  }

  thread.forEach((m) => {
    const row = document.createElement('div');
    row.className = `msg-row ${m.sender}`;
    row.innerHTML = `
      <div class="msg-bubble">${escapeHTML(m.text)}</div>
      ${m.photo ? renderPhotoCardSVG(m.photo) : ''}
      <div class="msg-time">${escapeHTML(m.time)}</div>
    `;
    chatBox.appendChild(row);
  });

  chatBox.scrollTop = chatBox.scrollHeight;
}

function renderWorldAndGallery() {
  document.getElementById('worldNameInput').value = state.world.name;
  document.getElementById('worldWeatherInput').value = state.world.weather;
  document.getElementById('worldSpotInput').value = state.world.spot;
  document.getElementById('galleryCount').textContent = state.gallery.length;

  const grid = document.getElementById('photoGalleryGrid');
  grid.innerHTML = '';
  if (state.gallery.length === 0) {
    grid.innerHTML = `<p style="font-size: 0.82rem; color: var(--text-muted);">No photo cards saved yet. Ask a chatmate for a pic in Chats!</p>`;
    return;
  }

  state.gallery.forEach((p) => {
    const thumb = document.createElement('div');
    thumb.className = 'gallery-thumb';
    thumb.innerHTML = `
      ${renderPhotoCardSVG(p)}
      <div class="gallery-thumb-cap">${escapeHTML(p.senderName)} • ${escapeHTML(p.time)}</div>
    `;
    grid.appendChild(thumb);
  });
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('publishPostBtn').addEventListener('click', () => {
  const input = document.getElementById('postInput');
  const text = input.value.trim();
  if (!text) return;

  state.posts.unshift({
    id: `p-${Date.now()}`,
    authorId: state.account.userId,
    author: state.account.ign,
    avatar: state.account.avatar,
    time: 'Just now',
    text,
    likes: 0,
    likedByUser: false
  });
  input.value = '';
  saveState();
  renderFeed();
});

document.getElementById('connectSearchInput').addEventListener('input', renderConnectDirectory);

function sendChatMessage(text, forcePhoto = false) {
  const clean = text.trim();
  if (!clean && !forcePhoto) return;

  const targetId = state.activeChatId;
  if (!targetId) return;
  if (!state.messages[targetId]) state.messages[targetId] = [];

  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.messages[targetId].push({
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: 'user',
    text: clean || 'Can you send me a pic of your current spot?',
    time: nowTime,
    photo: null
  });

  const targets = getAllChatTargets();
  const targetObj = targets.find((t) => t.id === targetId);
  const wantsPhoto = forcePhoto || /\b(pic|photo|picture|snapshot|view|spot)\b/i.test(clean);

  if (targetObj && targetObj.isPersona) {
    let photoObj = null;
    if (wantsPhoto) {
      const tpl = SCENIC_TEMPLATES[Math.floor(Math.random() * SCENIC_TEMPLATES.length)];
      photoObj = {
        id: `ph-${Date.now()}`,
        ...tpl,
        senderName: targetObj.name,
        time: nowTime
      };
      state.gallery.unshift(photoObj);
    }

    const replies = [
      `Right here in ${state.world.name}! ${clean ? `About "${clean}"—I'm totally down.` : 'What should we do next?'}`,
      `Catching ${state.world.weather.toLowerCase()} over at ${state.world.spot}. Unlimited chat anytime!`,
      wantsPhoto
        ? `Here is a snapshot from my spot in ${state.world.name} for you!`
        : `Always here to chat with ${state.account.ign}. Tell me more!`
    ];

    state.messages[targetId].push({
      id: `m-r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'peer',
      text: replies[Math.floor(Math.random() * replies.length)],
      time: nowTime,
      photo: photoObj
    });
  }

  saveState();
  renderChats();
  renderWorldAndGallery();
}

document.getElementById('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  sendChatMessage(input.value, false);
  input.value = '';
});

document.getElementById('requestPhotoBtn').addEventListener('click', () => {
  const input = document.getElementById('chatInput');
  sendChatMessage(input.value || 'Can you send a pic of where you are?', true);
  input.value = '';
});

document.querySelectorAll('.quick-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    sendChatMessage(chip.dataset.prompt, chip.dataset.prompt.includes('pic'));
  });
});

document.getElementById('saveWorldBtn').addEventListener('click', () => {
  state.world.name = document.getElementById('worldNameInput').value.trim() || 'Aether District';
  state.world.weather = document.getElementById('worldWeatherInput').value.trim() || 'Clear skies';
  state.world.spot = document.getElementById('worldSpotInput').value.trim() || 'Skyline Cafe';
  saveState();
  renderFeed();
  renderWorldAndGallery();
});

const accountModal = document.getElementById('accountModal');
function openAccountModal() {
  document.getElementById('loginIgnInput').value = state.account.ign;
  document.getElementById('loginUserIdInput').value = state.account.userId;
  document.getElementById('loginAvatarInput').value = state.account.avatar;
  document.getElementById('loginBioInput').value = state.account.bio;
  accountModal.classList.add('open');
}

document.getElementById('openAccountModalBtn').addEventListener('click', openAccountModal);
document.getElementById('quickSwitchAccountBtn').addEventListener('click', openAccountModal);
document.getElementById('closeAccountModalBtn').addEventListener('click', () => accountModal.classList.remove('open'));

document.getElementById('saveAccountBtn').addEventListener('click', () => {
  const ign = document.getElementById('loginIgnInput').value.trim() || 'PlayerOne';
  const userId = (document.getElementById('loginUserIdInput').value.trim() || 'ST-1001').toUpperCase();
  const avatar = document.getElementById('loginAvatarInput').value.trim() || '😎';
  const bio = document.getElementById('loginBioInput').value.trim() || 'Hanging out in the Status world.';

  state.account = { ...state.account, ign, userId, avatar, bio };
  syncAccountIntoDirectory();
  saveState();
  accountModal.classList.remove('open');
  renderAll();
});

const statusModal = document.getElementById('statusModal');
document.getElementById('openStatusModalBtn').addEventListener('click', () => {
  document.getElementById('customStatusInput').value = state.account.status;
  statusModal.classList.add('open');
});
document.getElementById('closeStatusModalBtn').addEventListener('click', () => statusModal.classList.remove('open'));

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('customStatusInput').value = btn.textContent;
  });
});

document.getElementById('saveStatusBtn').addEventListener('click', () => {
  const nextStatus = document.getElementById('customStatusInput').value.trim();
  if (nextStatus) {
    state.account.status = nextStatus;
    syncAccountIntoDirectory();
    saveState();
    renderHeaderAndAccount();
    renderConnectDirectory();
  }
  statusModal.classList.remove('open');
});

const createCharModal = document.getElementById('createCharModal');
document.getElementById('openCreateCharBtn').addEventListener('click', () => {
  document.getElementById('newCharName').value = '';
  createCharModal.classList.add('open');
});
document.getElementById('closeCreateModalBtn').addEventListener('click', () => createCharModal.classList.remove('open'));

document.getElementById('saveNewCharBtn').addEventListener('click', () => {
  const name = document.getElementById('newCharName').value.trim();
  if (!name) return;
  const avatar = document.getElementById('newCharAvatar').value.trim() || '🌙';
  const mood = document.getElementById('newCharMood').value.trim() || 'Chilling';
  const style = document.getElementById('newCharStyle').value.trim() || 'friendly';
  const id = `char-${Date.now()}`;
  const userId = `ST-${Math.floor(2000 + Math.random() * 7999)}`;

  state.characters.push({ id, userId, name, avatar, mood, style, isPersona: true });
  state.registeredUsers.push({ userId, ign: name, avatar, bio: style, status: mood, isPersona: true });
  state.followingIds.push(userId);
  state.messages[id] = [
    {
      id: `m-init-${Date.now()}`,
      sender: 'peer',
      text: `Hey ${state.account.ign}! I'm ${name} (${userId}). Ask me for a pic or chat anytime!`,
      time: 'Now',
      photo: null
    }
  ];
  state.activeChatId = id;
  saveState();
  createCharModal.classList.remove('open');
  renderAll();
});

if (channel) {
  channel.onmessage = (event) => {
    if (event.data && event.data.type === 'STATE_SYNC' && event.data.state) {
      state = event.data.state;
      renderAll();
    }
  };
}

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY && event.newValue) {
    state = loadState();
    renderAll();
  }
});

function renderAll() {
  syncAccountIntoDirectory();
  renderHeaderAndAccount();
  renderPersonas();
  renderFeed();
  renderConnectDirectory();
  renderChats();
  renderWorldAndGallery();
}

renderAll();
