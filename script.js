(() => {
  'use strict';

  // =========================================================================
  // Constants & Storage Keys
  // =========================================================================
  const STORAGE_KEYS = {
    ITEMS: 'findback_items_v1',
    THREADS: 'findback_threads_v1',
    DEVICE_ID: 'findback_device_id_v1',
    THEME: 'findback_theme_v1'
  };

  const CATEGORIES = [
    'Bottles & Lunchboxes',
    'ID Cards & Wallets',
    'Electronics & Calculators',
    'Keys',
    'Books & Stationery',
    'Accessories & Other'
  ];

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'with', 'without', 'near', 'at', 'in',
    'on', 'of', 'for', 'to', 'by', 'from', 'is', 'it', 'this', 'that', 'my',
    'left', 'lost', 'found', 'item', 'thing', 'some', 'very', 'small', 'large',
    'big', 'old', 'new', 'one', 'two', 'three', 'after', 'before', 'around'
  ]);

  const COLOR_WORDS = new Set([
    'blue', 'navy', 'red', 'crimson', 'green', 'olive', 'black', 'white',
    'silver', 'grey', 'gray', 'brown', 'tan', 'yellow', 'gold', 'orange',
    'pink', 'purple', 'violet', 'maroon', 'teal', 'beige'
  ]);

  const TOKEN_SYNONYMS = {
    bottles: 'bottle',
    lunchboxes: 'lunchbox',
    wallets: 'wallet',
    calculators: 'calculator',
    calc: 'calculator',
    keys: 'key',
    keychain: 'key',
    lanyards: 'lanyard',
    cards: 'card',
    pass: 'card',
    cardholder: 'wallet',
    insulated: 'steel',
    stainless: 'steel',
    thermos: 'bottle',
    laboratory: 'lab',
    corridor: 'hall',
    hallway: 'hall',
    pens: 'pen',
    pencils: 'pencil',
    books: 'book',
    notebooks: 'notebook'
  };

  const ZONE_GROUPS = [
    ['science', 'chemistry', 'physics', 'biology', 'lab'],
    ['gate', 'entrance', 'security', 'park'],
    ['library', 'reading', 'study'],
    ['math', 'room', 'wing', 'classroom']
  ];

  // =========================================================================
  // Application State
  // =========================================================================
  const state = {
    deviceId: '',
    theme: 'dark',
    items: [],
    threads: [],
    filterTab: 'all', // 'all' | 'lost' | 'found'
    showArchive: false,
    filterCategory: 'all',
    searchQuery: '',
    matchesExpanded: true,
    postType: 'lost',
    uploadedPhotoDataUrl: null,
    unlockedItemIds: new Set(),
    activeThreadItemId: null,
    activeThreadId: null,
    activeThreadRoleOverride: null, // null | 'claimant' | 'poster'
    activeReturnItemId: null
  };

  // =========================================================================
  // DOM References
  // =========================================================================
  const dom = {
    statLost: document.getElementById('stat-lost'),
    statFound: document.getElementById('stat-found'),
    statReturned: document.getElementById('stat-returned'),
    claimsBadge: document.getElementById('claims-badge'),

    btnOpenPost: document.getElementById('btn-open-post'),
    btnOpenClaims: document.getElementById('btn-open-claims'),
    btnToggleTheme: document.getElementById('btn-toggle-theme'),
    themeIcon: document.getElementById('theme-icon'),
    themeLabel: document.getElementById('theme-label'),
    btnResetDemo: document.getElementById('btn-reset-demo'),

    matchesBanner: document.getElementById('matches-banner'),
    matchesCount: document.getElementById('matches-count'),
    matchesList: document.getElementById('matches-list'),
    btnToggleMatches: document.getElementById('btn-toggle-matches'),

    tabButtons: document.querySelectorAll('.tab-btn'),
    btnArchiveToggle: document.getElementById('btn-archive-toggle'),
    countAll: document.getElementById('count-all'),
    countLost: document.getElementById('count-lost'),
    countFound: document.getElementById('count-found'),
    countReturned: document.getElementById('count-returned'),

    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    filterCategory: document.getElementById('filter-category'),
    boardStatusText: document.getElementById('board-status-text'),

    itemsGrid: document.getElementById('items-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    btnEmptyReset: document.getElementById('btn-empty-reset'),

    // Post Modal
    modalPost: document.getElementById('modal-post'),
    postForm: document.getElementById('post-item-form'),
    postSuccessView: document.getElementById('post-success-view'),
    toggleLost: document.getElementById('toggle-lost'),
    toggleFound: document.getElementById('toggle-found'),
    inputName: document.getElementById('item-name'),
    inputCategory: document.getElementById('item-category'),
    inputWhen: document.getElementById('item-when'),
    inputLocation: document.getElementById('item-location'),
    inputDesc: document.getElementById('item-description'),
    inputPhoto: document.getElementById('item-photo'),
    photoUploadArea: document.getElementById('photo-upload-area'),
    photoUploadPrompt: document.getElementById('photo-upload-prompt'),
    photoPreviewWrap: document.getElementById('photo-preview-wrap'),
    photoPreviewImg: document.getElementById('photo-preview-img'),
    btnRemovePhoto: document.getElementById('btn-remove-photo'),
    postFormError: document.getElementById('post-form-error'),
    generatedPinDisplay: document.getElementById('generated-pin-display'),
    btnCopyPin: document.getElementById('btn-copy-pin'),
    btnDonePost: document.getElementById('btn-done-post'),

    // Compare Modal
    modalCompare: document.getElementById('modal-compare'),
    compareReasons: document.getElementById('compare-match-reasons'),
    compareGrid: document.getElementById('compare-grid'),

    // Thread Modal
    modalThread: document.getElementById('modal-thread'),
    threadItemSummary: document.getElementById('thread-item-summary'),
    threadRoleBar: document.getElementById('thread-role-bar'),
    verificationPinned: document.getElementById('verification-pinned'),
    threadMessages: document.getElementById('thread-messages'),
    threadComposeForm: document.getElementById('thread-compose-form'),
    verificationInputWrap: document.getElementById('verification-input-wrap'),
    claimVerificationInput: document.getElementById('claim-verification-input'),
    threadMessageInput: document.getElementById('thread-message-input'),
    threadFormError: document.getElementById('thread-form-error'),

    // Return Modal
    modalReturn: document.getElementById('modal-return'),
    returnModalBody: document.getElementById('return-modal-body'),

    // Claims Drawer
    drawerClaims: document.getElementById('drawer-claims'),
    btnCloseClaims: document.getElementById('btn-close-claims'),
    claimsDrawerList: document.getElementById('claims-drawer-list'),

    toastContainer: document.getElementById('toast-container')
  };

  // =========================================================================
  // Initialization & Seed Data
  // =========================================================================
  function getOrCreateDeviceId() {
    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      id = 'dev_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
  }

  function toLocalDateTimeInputValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      date.getFullYear() +
      '-' + pad(date.getMonth() + 1) +
      '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) +
      ':' + pad(date.getMinutes())
    );
  }

  function hoursAgoIso(hours) {
    return new Date(Date.now() - hours * 3600 * 1000).toISOString();
  }

  function createSeedItems() {
    return [
      {
        id: 'seed-bottle-lost',
        type: 'lost',
        name: 'Blue Insulated Water Bottle',
        category: 'Bottles & Lunchboxes',
        location: 'Science Lab, 1st Floor',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 4 * 3600 * 1000)),
        description:
          'Matte navy blue 750ml insulated steel bottle with a black screw cap. Left near the lab sink after 4th period.',
        photoDataUrl: null,
        pin: '4821',
        deviceId: 'seed_student_1',
        status: 'active',
        createdAt: hoursAgoIso(4),
        returnedAt: null
      },
      {
        id: 'seed-bottle-found',
        type: 'found',
        name: 'Blue Steel Bottle with Space Sticker',
        category: 'Bottles & Lunchboxes',
        location: 'Chemistry Corridor Bench',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 2 * 3600 * 1000)),
        description:
          'Found a blue stainless steel insulated bottle with a small astronaut/space sticker on the bottom near the Chemistry Lab corridor.',
        photoDataUrl: null,
        pin: '7319',
        deviceId: 'seed_student_2',
        status: 'active',
        createdAt: hoursAgoIso(2),
        returnedAt: null
      },
      {
        id: 'seed-keys-found',
        type: 'found',
        name: 'Silver House Keys with Red Lanyard',
        category: 'Keys',
        location: 'Block C Park Gate',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 6 * 3600 * 1000)),
        description:
          'Set of 3 silver keys on a brass ring attached to a worn red woven lanyard. Left with the Block C gate security guard.',
        photoDataUrl: null,
        pin: '5904',
        deviceId: 'seed_resident_1',
        status: 'active',
        createdAt: hoursAgoIso(6),
        returnedAt: null
      },
      {
        id: 'seed-calc-lost',
        type: 'lost',
        name: 'Casio fx-991EX Scientific Calculator',
        category: 'Electronics & Calculators',
        location: 'Room 204 / Math Wing',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 18 * 3600 * 1000)),
        description:
          'Black Casio scientific calculator with faint initials "A.K." scratched inside the back slide cover.',
        photoDataUrl: null,
        pin: '2640',
        deviceId: 'seed_student_3',
        status: 'active',
        createdAt: hoursAgoIso(18),
        returnedAt: null
      },
      {
        id: 'seed-pouch-found',
        type: 'found',
        name: 'Green Canvas Pencil Pouch & Geometry Set',
        category: 'Books & Stationery',
        location: 'School Library 2nd Floor',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 24 * 3600 * 1000)),
        description:
          'Zippered olive green canvas pouch containing blue gel pens, a metal compass, and a 15cm steel ruler on Study Table 4.',
        photoDataUrl: null,
        pin: '8152',
        deviceId: 'seed_student_4',
        status: 'active',
        createdAt: hoursAgoIso(24),
        returnedAt: null
      },
      {
        id: 'seed-id-lost',
        type: 'lost',
        name: 'Brown Leather Colony Gate Pass & ID Holder',
        category: 'ID Cards & Wallets',
        location: 'Maple Enclave Main Gate',
        when: toLocalDateTimeInputValue(new Date(Date.now() - 30 * 3600 * 1000)),
        description:
          'Slim brown leather cardholder containing a student bus pass and Maple Enclave resident entry card.',
        photoDataUrl: null,
        pin: '6037',
        deviceId: 'seed_resident_2',
        status: 'active',
        createdAt: hoursAgoIso(30),
        returnedAt: null
      }
    ];
  }

  function loadData() {
    state.deviceId = getOrCreateDeviceId();

    const rawItems = localStorage.getItem(STORAGE_KEYS.ITEMS);
    if (rawItems === null) {
      state.items = createSeedItems();
      saveItems();
    } else {
      try {
        const parsed = JSON.parse(rawItems);
        state.items = Array.isArray(parsed) ? parsed : createSeedItems();
      } catch {
        state.items = createSeedItems();
        saveItems();
      }
    }

    const rawThreads = localStorage.getItem(STORAGE_KEYS.THREADS);
    if (rawThreads === null) {
      state.threads = [];
      saveThreads();
    } else {
      try {
        const parsed = JSON.parse(rawThreads);
        state.threads = Array.isArray(parsed) ? parsed : [];
      } catch {
        state.threads = [];
        saveThreads();
      }
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(state.items));
    } catch {
      showToast('Storage limit reached. Try removing large photos.');
    }
  }

  function saveThreads() {
    try {
      localStorage.setItem(STORAGE_KEYS.THREADS, JSON.stringify(state.threads));
    } catch {
      showToast('Could not save messages to local storage.');
    }
  }

  function resetDemoData() {
    state.items = createSeedItems();
    state.threads = [];
    state.unlockedItemIds.clear();
    state.filterTab = 'all';
    state.showArchive = false;
    state.filterCategory = 'all';
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.filterCategory.value = 'all';
    saveItems();
    saveThreads();
    renderAll();
    showToast('Demo data reset to 6 pre-loaded school & colony items.');
  }

  // =========================================================================
  // Helpers: Escaping, Formatting, Icons, Image Compression
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatWhen(whenStr) {
    if (!whenStr) return 'Recently';
    const d = new Date(whenStr);
    if (Number.isNaN(d.getTime())) return whenStr;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatShortTime(isoStr) {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  function getCategoryIconSvg(category) {
    switch (category) {
      case 'Bottles & Lunchboxes':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="9.5" y="2" width="5" height="3" rx="1" fill="#050608" stroke="#93c5fd" stroke-width="1.2"></rect>
          <path d="M8.5 6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2l1.2 2.2v11a2.3 2.3 0 0 1-2.3 2.3H9.6a2.3 2.3 0 0 1-2.3-2.3v-11l1.2-2.2z" fill="#2563eb"></path>
          <rect x="7.3" y="11" width="9.4" height="5" fill="#facc15"></rect>
          <path d="M9.5 8.2h5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"></path>
        </svg>`;
      case 'ID Cards & Wallets':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="#1d4ed8"></rect>
          <rect x="4" y="7" width="16" height="2.2" rx="1" fill="#facc15"></rect>
          <circle cx="7.8" cy="14" r="2.2" fill="#22c55e"></circle>
          <path d="M12.2 12.6h6.5M12.2 15.6h4.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round"></path>
        </svg>`;
      case 'Electronics & Calculators':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="2" width="16" height="20" rx="2.5" fill="#1d4ed8"></rect>
          <rect x="6.5" y="4.5" width="11" height="4.5" rx="1" fill="#22c55e"></rect>
          <rect x="6.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="10.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="14.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#facc15"></rect>
          <rect x="6.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="10.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="14.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#ef4444"></rect>
        </svg>`;
      case 'Keys':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <path d="M10 10.5 19.5 2l2.5 2.5-1.6 1.6-2-2-1.4 1.4 2 2-1.8 1.8-4.2 4.2" stroke="#facc15" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
          <circle cx="8" cy="16" r="5" fill="#facc15"></circle>
          <circle cx="7" cy="17" r="1.7" fill="#050608"></circle>
          <path d="M3.5 12.5 2 8l4.5-1.5" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>`;
      case 'Books & Stationery':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="2.5" width="16" height="19" rx="2.2" fill="#16a34a"></rect>
          <path d="M4 17.5h16v2.2a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19.7v-2.2z" fill="#ffffff"></path>
          <path d="M14.5 2.5h3v7.5l-1.5-1.3-1.5 1.3V2.5z" fill="#facc15"></path>
          <path d="M7.5 7.5h5M7.5 11h7" stroke="#ffffff" stroke-width="2" stroke-linecap="round"></path>
        </svg>`;
      default:
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <polygon points="12 2 21 7 12 12 3 7 12 2" fill="#facc15"></polygon>
          <polygon points="3 7 12 12 12 22 3 17 3 7" fill="#2563eb"></polygon>
          <polygon points="21 7 12 12 12 22 21 17 21 7" fill="#16a34a"></polygon>
        </svg>`;
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = () => {
          const maxDim = 480;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function isOwnerOf(item) {
    return item.deviceId === state.deviceId || state.unlockedItemIds.has(item.id);
  }

  function isDemoSeedItem(item) {
    return Boolean(item && typeof item.id === 'string' && item.id.startsWith('seed-'));
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  // =========================================================================
  // Smart Auto-Match Engine
  // =========================================================================
  function tokenize(text) {
    const raw = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    const out = new Set();
    for (let word of raw) {
      if (word.length < 2 || STOP_WORDS.has(word)) continue;
      if (TOKEN_SYNONYMS[word]) {
        word = TOKEN_SYNONYMS[word];
      } else if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) {
        word = word.slice(0, -1);
      }
      out.add(word);
    }
    return out;
  }

  function extractColors(tokenSet) {
    const colors = new Set();
    for (const t of tokenSet) {
      if (COLOR_WORDS.has(t)) colors.add(t);
    }
    return colors;
  }

  function locationZoneMatch(locA, locB) {
    const tokA = tokenize(locA);
    const tokB = tokenize(locB);
    const sharedLoc = [];
    for (const t of tokA) {
      if (tokB.has(t)) sharedLoc.push(t);
    }
    let relatedZone = false;
    for (const group of ZONE_GROUPS) {
      const aHas = group.some((g) => tokA.has(g));
      const bHas = group.some((g) => tokB.has(g));
      if (aHas && bHas) {
        relatedZone = true;
        break;
      }
    }
    return { sharedLoc, relatedZone };
  }

  function scorePair(lostItem, foundItem) {
    const lostTitleTokens = tokenize(lostItem.name);
    const foundTitleTokens = tokenize(foundItem.name);
    const lostAllTokens = tokenize(`${lostItem.name} ${lostItem.description}`);
    const foundAllTokens = tokenize(`${foundItem.name} ${foundItem.description}`);

    const sharedTitle = [];
    for (const t of lostTitleTokens) {
      if (foundTitleTokens.has(t)) sharedTitle.push(t);
    }

    const sharedAll = [];
    for (const t of lostAllTokens) {
      if (foundAllTokens.has(t)) sharedAll.push(t);
    }

    if (sharedAll.length === 0) {
      return null;
    }

    let score = 0;
    const reasons = [];

    // Title keyword overlap
    score += Math.min(sharedTitle.length * 18, 42);
    // General keyword overlap across name + description
    const extraShared = sharedAll.filter((t) => !sharedTitle.includes(t));
    score += Math.min(extraShared.length * 10, 26);

    if (sharedAll.length > 0) {
      reasons.push(`Keywords: ${sharedAll.slice(0, 4).join(', ')}`);
    }

    // Category match
    const sameCategory = lostItem.category === foundItem.category;
    if (sameCategory) {
      score += 25;
      reasons.push(`Same category (${lostItem.category})`);
    }

    // Color consistency
    const lostColors = extractColors(lostAllTokens);
    const foundColors = extractColors(foundAllTokens);
    const sharedColors = [...lostColors].filter((c) => foundColors.has(c));
    if (sharedColors.length > 0) {
      score += 12;
    } else if (lostColors.size > 0 && foundColors.size > 0) {
      score -= 15;
    }

    // Location similarity
    const locSim = locationZoneMatch(
      `${lostItem.location} ${lostItem.description}`,
      `${foundItem.location} ${foundItem.description}`
    );
    if (locSim.sharedLoc.length > 0) {
      score += Math.min(locSim.sharedLoc.length * 14, 24);
      reasons.push(`Nearby area (${locSim.sharedLoc.join(', ')})`);
    } else if (locSim.relatedZone) {
      score += 12;
      reasons.push('Nearby campus/colony zone');
    }

    if (score < 45) return null;

    return {
      id: `${lostItem.id}__${foundItem.id}`,
      lostItem,
      foundItem,
      score: Math.min(score, 99),
      sharedKeywords: sharedAll,
      reasons
    };
  }

  function computeAutoMatches() {
    const activeLost = state.items.filter((i) => i.status === 'active' && i.type === 'lost');
    const activeFound = state.items.filter((i) => i.status === 'active' && i.type === 'found');
    const matches = [];

    for (const lostItem of activeLost) {
      for (const foundItem of activeFound) {
        const result = scorePair(lostItem, foundItem);
        if (result) {
          matches.push(result);
        }
      }
    }

    matches.sort((a, b) => b.score - a.score);
    return matches;
  }

  // =========================================================================
  // Rendering Functions
  // =========================================================================
  function renderStats() {
    const activeLost = state.items.filter((i) => i.status === 'active' && i.type === 'lost').length;
    const activeFound = state.items.filter((i) => i.status === 'active' && i.type === 'found').length;
    const returnedCount = state.items.filter((i) => i.status === 'returned').length;
    const activeAll = activeLost + activeFound;

    dom.statLost.textContent = activeLost;
    dom.statFound.textContent = activeFound;
    dom.statReturned.textContent = returnedCount;

    dom.countAll.textContent = activeAll;
    dom.countLost.textContent = activeLost;
    dom.countFound.textContent = activeFound;
    dom.countReturned.textContent = returnedCount;

    const myThreads = getMyThreads();
    if (myThreads.length > 0) {
      dom.claimsBadge.textContent = myThreads.length;
      dom.claimsBadge.classList.remove('hidden');
    } else {
      dom.claimsBadge.classList.add('hidden');
    }
  }

  function renderMatchesBanner(matches) {
    if (matches.length === 0) {
      dom.matchesBanner.classList.add('hidden');
      dom.matchesList.innerHTML = '';
      return;
    }

    dom.matchesBanner.classList.remove('hidden');
    dom.matchesCount.textContent = matches.length;
    dom.btnToggleMatches.textContent = state.matchesExpanded ? 'Hide' : 'Show';
    dom.btnToggleMatches.setAttribute('aria-expanded', String(state.matchesExpanded));
    dom.matchesList.classList.toggle('hidden', !state.matchesExpanded);

    dom.matchesList.innerHTML = matches
      .map(
        (m) => `
      <div class="match-pair-chip">
        <div class="match-pair-info">
          <div class="match-pair-names">
            <span class="pill-badge pill-lost">Lost</span>
            <span>${escapeHtml(m.lostItem.name)}</span>
            <span aria-hidden="true">&harr;</span>
            <span class="pill-badge pill-found">Found</span>
            <span>${escapeHtml(m.foundItem.name)}</span>
          </div>
          <div class="match-pair-meta">
            ${m.score}% match &bull; ${escapeHtml(m.reasons.join(' • '))}
          </div>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-match"
          data-compare-lost="${escapeHtml(m.lostItem.id)}"
          data-compare-found="${escapeHtml(m.foundItem.id)}"
        >
          Compare Match
        </button>
      </div>`
      )
      .join('');
  }

  function getFilteredItems() {
    const query = state.searchQuery.trim().toLowerCase();

    return state.items
      .filter((item) => {
        if (state.showArchive) {
          if (item.status !== 'returned') return false;
        } else {
          if (item.status !== 'active') return false;
          if (state.filterTab === 'lost' && item.type !== 'lost') return false;
          if (state.filterTab === 'found' && item.type !== 'found') return false;
        }

        if (state.filterCategory !== 'all' && item.category !== state.filterCategory) {
          return false;
        }

        if (query) {
          const haystack = `${item.name} ${item.location} ${item.description} ${item.category}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function renderControlsUI() {
    dom.tabButtons.forEach((btn) => {
      const isSelected = !state.showArchive && btn.dataset.tab === state.filterTab;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    dom.btnArchiveToggle.classList.toggle('active', state.showArchive);
    dom.btnArchiveToggle.setAttribute('aria-pressed', String(state.showArchive));
    dom.btnClearSearch.classList.toggle('hidden', state.searchQuery.length === 0);
  }

  function renderGrid(matches) {
    const filtered = getFilteredItems();

    // Map each active item ID to its best match
    const bestMatchByItemId = new Map();
    for (const m of matches) {
      if (!bestMatchByItemId.has(m.lostItem.id)) {
        bestMatchByItemId.set(m.lostItem.id, m);
      }
      if (!bestMatchByItemId.has(m.foundItem.id)) {
        bestMatchByItemId.set(m.foundItem.id, m);
      }
    }

    const modeLabel = state.showArchive
      ? 'Returned Archive'
      : state.filterTab === 'lost'
      ? 'Active Lost Items'
      : state.filterTab === 'found'
      ? 'Active Found Items'
      : 'All Active Items';
    dom.boardStatusText.textContent = `Showing ${filtered.length} ${modeLabel}${
      state.filterCategory !== 'all' ? ` in ${state.filterCategory}` : ''
    }`;

    if (filtered.length === 0) {
      dom.itemsGrid.innerHTML = '';
      dom.emptyState.classList.remove('hidden');
      if (state.showArchive) {
        dom.emptyTitle.textContent = 'No returned items in the archive yet';
        dom.emptyDesc.textContent = 'When an owner or finder marks a listing as returned, it appears here with a Reunited badge.';
      } else {
        dom.emptyTitle.textContent = 'No matching items found';
        dom.emptyDesc.textContent = 'Try clearing your search or switching filters, or report a new Lost / Found item.';
      }
      return;
    }

    dom.emptyState.classList.add('hidden');

    dom.itemsGrid.innerHTML = filtered
      .map((item) => {
        const isReturned = item.status === 'returned';
        const match = !isReturned ? bestMatchByItemId.get(item.id) : null;
        const owner = isOwnerOf(item);
        const itemThreads = state.threads.filter((t) => t.itemId === item.id);
        const msgCount = itemThreads.reduce((sum, t) => sum + t.messages.length, 0);

        const typeBadge = isReturned
          ? `<span class="pill-badge pill-reunited">Reunited</span>`
          : item.type === 'lost'
          ? `<span class="pill-badge pill-lost">Lost</span>`
          : `<span class="pill-badge pill-found">Found</span>`;

        const mediaClass = isReturned ? 'type-returned' : item.type === 'lost' ? 'type-lost' : 'type-found';
        const mediaContent = item.photoDataUrl
          ? `<img src="${escapeHtml(item.photoDataUrl)}" alt="${escapeHtml(item.name)}" loading="lazy" />`
          : `<div class="fallback-icon-box">
              <div class="fallback-icon-circle">${getCategoryIconSvg(item.category)}</div>
              <span class="fallback-cat-label">${escapeHtml(item.category)}</span>
            </div>`;

        const matchRowHtml = match
          ? `<div class="card-match-row">
              <span class="card-match-label">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><polygon points="13 2 3 14 11.5 14 10.5 22 21 10 12.5 10 13 2" fill="#facc15"></polygon></svg>
                Possible Match Found!
              </span>
              <button
                type="button"
                class="btn btn-sm btn-match"
                data-compare-lost="${escapeHtml(match.lostItem.id)}"
                data-compare-found="${escapeHtml(match.foundItem.id)}"
              >
                Compare Match
              </button>
            </div>`
          : '';

        const primaryActionLabel = owner
          ? `Messages${msgCount > 0 ? ` (${msgCount})` : ''}`
          : item.type === 'found'
          ? 'This is Mine'
          : 'I Found This';

        const primaryBtnClass = owner
          ? 'btn-secondary'
          : item.type === 'found'
          ? 'btn-found'
          : 'btn-lost';

        const footerHtml = isReturned
          ? `<div class="reunited-footer-note">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#22c55e"></circle><path d="m8 12.5 2.7 2.7 5.5-5.8" stroke="#052e16" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
              <span>Returned ${escapeHtml(formatWhen(item.returnedAt))}</span>
            </div>
            ${
              msgCount > 0
                ? `<button type="button" class="btn btn-sm btn-ghost" data-open-thread="${escapeHtml(item.id)}">View Thread (${msgCount})</button>`
                : ''
            }`
          : `<button
              type="button"
              class="btn ${primaryBtnClass} btn-primary-action"
              data-open-thread="${escapeHtml(item.id)}"
            >
              ${escapeHtml(primaryActionLabel)}${!owner && msgCount > 0 ? ` (${msgCount})` : ''}
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              data-open-return="${escapeHtml(item.id)}"
              title="Verify with device or 4-digit Poster PIN to mark as returned"
            >
              Mark as Returned
            </button>`;

        return `
        <article class="item-card ${isReturned ? 'is-returned' : item.type === 'lost' ? 'is-lost' : 'is-found'} ${match ? 'has-match' : ''}">
          <div class="card-media ${mediaClass}">
            ${mediaContent}
            <div class="card-badges-top">
              ${typeBadge}
              ${owner ? `<span class="owner-badge">Your Listing</span>` : ''}
            </div>
          </div>

          <div class="card-body">
            ${matchRowHtml}
            <span class="card-category">${escapeHtml(item.category)}</span>
            <h3 class="card-title">${escapeHtml(item.name)}</h3>

            <div class="card-meta-list">
              <div class="card-meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z" fill="#ef4444"></path><circle cx="12" cy="9" r="2.6" fill="#ffffff"></circle></svg>
                <span>${escapeHtml(item.location)}</span>
              </div>
              <div class="card-meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#3b82f6"></circle><path d="M12 7v5.2l3.4 2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                <span>${escapeHtml(formatWhen(item.when))}</span>
              </div>
            </div>

            <p class="card-desc">${escapeHtml(item.description)}</p>
          </div>

          <div class="card-footer">
            ${footerHtml}
          </div>
        </article>`;
      })
      .join('');
  }

  function renderAll() {
    const matches = computeAutoMatches();
    renderStats();
    renderControlsUI();
    renderMatchesBanner(matches);
    renderGrid(matches);
  }

  // =========================================================================
  // Post Item Modal Flow
  // =========================================================================
  function setPostType(type) {
    state.postType = type;
    const isLost = type === 'lost';
    dom.toggleLost.classList.toggle('active-lost', isLost);
    dom.toggleLost.setAttribute('aria-pressed', String(isLost));
    dom.toggleFound.classList.toggle('active-found', !isLost);
    dom.toggleFound.setAttribute('aria-pressed', String(!isLost));
  }

  function clearUploadedPhoto() {
    state.uploadedPhotoDataUrl = null;
    dom.inputPhoto.value = '';
    dom.photoPreviewImg.src = '';
    dom.photoPreviewWrap.classList.add('hidden');
    dom.photoUploadPrompt.classList.remove('hidden');
  }

  function openPostModal() {
    dom.postForm.reset();
    dom.postFormError.classList.add('hidden');
    dom.postForm.classList.remove('hidden');
    dom.postSuccessView.classList.add('hidden');
    setPostType('lost');
    clearUploadedPhoto();
    dom.inputWhen.value = toLocalDateTimeInputValue(new Date());
    openModal(dom.modalPost);
    dom.inputName.focus();
  }

  function handlePostSubmit(e) {
    e.preventDefault();
    const name = dom.inputName.value.trim();
    const category = dom.inputCategory.value;
    const location = dom.inputLocation.value.trim();
    const when = dom.inputWhen.value;
    const description = dom.inputDesc.value.trim();

    if (!name || !category || !location || !when || !description) {
      dom.postFormError.textContent = 'Please complete all required fields before posting.';
      dom.postFormError.classList.remove('hidden');
      return;
    }

    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const newItem = {
      id: 'item_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: state.postType,
      name,
      category,
      location,
      when,
      description,
      photoDataUrl: state.uploadedPhotoDataUrl,
      pin,
      deviceId: state.deviceId,
      status: 'active',
      createdAt: new Date().toISOString(),
      returnedAt: null
    };

    state.items.unshift(newItem);
    state.unlockedItemIds.add(newItem.id);
    saveItems();

    // Switch board to Active view so user sees their item immediately
    state.showArchive = false;
    state.filterTab = 'all';
    renderAll();

    dom.generatedPinDisplay.textContent = pin;
    dom.postForm.classList.add('hidden');
    dom.postSuccessView.classList.remove('hidden');
  }

  // =========================================================================
  // Compare Match Modal
  // =========================================================================
  function openCompareModal(lostId, foundId) {
    const lostItem = state.items.find((i) => i.id === lostId);
    const foundItem = state.items.find((i) => i.id === foundId);
    if (!lostItem || !foundItem) return;

    const matchInfo = scorePair(lostItem, foundItem);
    dom.compareReasons.textContent = matchInfo
      ? `${matchInfo.score}% Match Confidence — ${matchInfo.reasons.join(' • ')}`
      : 'Side-by-side comparison of active Lost and Found listings';

    const keywordsHtml = matchInfo && matchInfo.sharedKeywords.length
      ? `<div class="compare-keywords">
          ${matchInfo.sharedKeywords.map((kw) => `<span class="keyword-tag">#${escapeHtml(kw)}</span>`).join('')}
        </div>`
      : '';

    const buildCompareCard = (item) => {
      const isLost = item.type === 'lost';
      const thumbHtml = item.photoDataUrl
        ? `<img src="${escapeHtml(item.photoDataUrl)}" alt="${escapeHtml(item.name)}" />`
        : `<div class="fallback-icon-box">${getCategoryIconSvg(item.category)}<span class="fallback-cat-label">${escapeHtml(item.category)}</span></div>`;

      const actionLabel = isOwnerOf(item)
        ? 'Open Messages'
        : isLost
        ? 'I Found This'
        : 'This is Mine';

      return `
      <div class="compare-card ${isLost ? 'compare-lost' : 'compare-found'}">
        <div>
          <span class="pill-badge ${isLost ? 'pill-lost' : 'pill-found'}">${isLost ? 'Lost Item' : 'Found Item'}</span>
        </div>
        <div class="compare-thumb">${thumbHtml}</div>
        <h3>${escapeHtml(item.name)}</h3>
        <div class="compare-detail-list">
          <div><strong>Category:</strong> ${escapeHtml(item.category)}</div>
          <div><strong>Location:</strong> ${escapeHtml(item.location)}</div>
          <div><strong>When:</strong> ${escapeHtml(formatWhen(item.when))}</div>
          <div><strong>Details:</strong> ${escapeHtml(item.description)}</div>
        </div>
        ${keywordsHtml}
        <button type="button" class="btn ${isLost ? 'btn-lost' : 'btn-found'}" data-compare-claim="${escapeHtml(item.id)}">
          ${escapeHtml(actionLabel)}
        </button>
      </div>`;
    };

    dom.compareGrid.innerHTML = buildCompareCard(lostItem) + buildCompareCard(foundItem);
    openModal(dom.modalCompare);
  }

  // =========================================================================
  // Private Claim & Message Thread Modal
  // =========================================================================
  function getThreadsForItem(itemId) {
    return state.threads
      .filter((t) => t.itemId === itemId)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  function getMyThreads() {
    return state.threads
      .filter((t) => {
        const item = state.items.find((i) => i.id === t.itemId);
        if (!item) return false;
        return t.claimantDeviceId === state.deviceId || isOwnerOf(item);
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  function openThreadModal(itemId, preferredThreadId = null) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    state.activeThreadItemId = itemId;
    state.activeThreadRoleOverride = null;

    const itemThreads = getThreadsForItem(itemId);
    const owner = isOwnerOf(item);

    if (preferredThreadId && itemThreads.some((t) => t.id === preferredThreadId)) {
      state.activeThreadId = preferredThreadId;
    } else if (owner) {
      state.activeThreadId = itemThreads[0] ? itemThreads[0].id : null;
    } else {
      const myClaimThread = itemThreads.find((t) => t.claimantDeviceId === state.deviceId);
      state.activeThreadId = myClaimThread ? myClaimThread.id : null;
    }

    dom.threadFormError.classList.add('hidden');
    dom.claimVerificationInput.value = '';
    dom.threadMessageInput.value = '';
    renderThreadModal();
    openModal(dom.modalThread);
  }

  function renderThreadModal() {
    const item = state.items.find((i) => i.id === state.activeThreadItemId);
    if (!item) return;

    const owner = isOwnerOf(item);
    const isReturned = item.status === 'returned';
    const itemThreads = getThreadsForItem(item.id);
    const activeThread = state.threads.find((t) => t.id === state.activeThreadId) || null;

    // Effective sending role
    const effectiveRole = state.activeThreadRoleOverride || (owner ? 'poster' : 'claimant');

    // Summary card
    const badgeClass = isReturned ? 'pill-reunited' : item.type === 'lost' ? 'pill-lost' : 'pill-found';
    const badgeText = isReturned ? 'Reunited' : item.type === 'lost' ? 'Lost' : 'Found';
    dom.threadItemSummary.innerHTML = `
      <div class="thread-summary-left">
        <span class="pill-badge ${badgeClass}">${badgeText}</span>
        <div>
          <div class="thread-summary-title">${escapeHtml(item.name)}</div>
          <div class="thread-summary-meta">${escapeHtml(item.location)} &bull; ${escapeHtml(formatWhen(item.when))}</div>
        </div>
      </div>
      ${
        !isReturned
          ? `<button type="button" class="btn btn-sm btn-ghost" id="btn-thread-mark-return">Mark as Returned</button>`
          : ''
      }
    `;

    // Role & PIN Unlock Bar
    let roleControlsHtml = '';
    if (owner) {
      const threadOptions =
        itemThreads.length > 0
          ? `<select id="select-item-thread" aria-label="Select claim thread">
              ${itemThreads
                .map(
                  (t, idx) =>
                    `<option value="${escapeHtml(t.id)}" ${
                      activeThread && t.id === activeThread.id ? 'selected' : ''
                    }>Claim #${idx + 1} (${escapeHtml(t.verificationDetail.slice(0, 26))})</option>`
                )
                .join('')}
            </select>`
          : '';
      roleControlsHtml = `
        <span><strong>Poster Access Verified</strong> &bull; PIN: <code>${escapeHtml(item.pin)}</code> (sending as ${
          effectiveRole === 'poster' ? 'Item Poster' : 'Claimant Preview'
        })</span>
        <div class="thread-role-controls">
          ${threadOptions}
          <button type="button" class="btn btn-sm btn-secondary" id="btn-toggle-role">
            Switch to ${effectiveRole === 'poster' ? 'Claimant' : 'Poster'}
          </button>
        </div>
      `;
    } else {
      const demoPinBadge = isDemoSeedItem(item)
        ? `<span class="demo-pin-inline">Demo PIN: <strong>${escapeHtml(item.pin)}</strong></span>`
        : '';
      roleControlsHtml = `
        <span>Sending as <strong>Claimant</strong></span>
        <div class="thread-pin-unlock">
          ${demoPinBadge}
          <input type="password" inputmode="numeric" maxlength="4" id="thread-pin-input" placeholder="PIN" aria-label="Poster 4-digit PIN" />
          <button type="button" class="btn btn-sm btn-secondary" id="btn-unlock-poster-thread">Poster Unlock</button>
        </div>
      `;
    }
    dom.threadRoleBar.innerHTML = roleControlsHtml;

    // Pinned verification detail
    if (activeThread && activeThread.verificationDetail) {
      dom.verificationPinned.innerHTML = `<strong>Verification Detail Provided:</strong> ${escapeHtml(
        activeThread.verificationDetail
      )}`;
      dom.verificationPinned.classList.remove('hidden');
    } else {
      dom.verificationPinned.classList.add('hidden');
    }

    // Messages list
    if (!activeThread || activeThread.messages.length === 0) {
      const emptyCopy = owner && itemThreads.length === 0
        ? 'No claims or messages on this listing yet. When someone clicks "' +
          (item.type === 'found' ? 'This is Mine' : 'I Found This') +
          '", their verification detail will appear here.'
        : 'Enter a verification detail below and send your first private message to coordinate pickup.';
      dom.threadMessages.innerHTML = `<p class="thread-empty-msg">${escapeHtml(emptyCopy)}</p>`;
    } else {
      dom.threadMessages.innerHTML = activeThread.messages
        .map(
          (msg) => `
        <div class="msg-bubble ${msg.senderRole === 'poster' ? 'msg-poster' : 'msg-claimant'}">
          <div class="msg-header">
            <span>${msg.senderRole === 'poster' ? 'Item Poster' : 'Claimant'}</span>
            <span>${escapeHtml(formatShortTime(msg.timestamp))}</span>
          </div>
          <div>${escapeHtml(msg.text)}</div>
        </div>`
        )
        .join('');
      dom.threadMessages.scrollTop = dom.threadMessages.scrollHeight;
    }

    // Compose area visibility & verification input requirement
    if (isReturned) {
      dom.threadComposeForm.classList.add('hidden');
    } else if (effectiveRole === 'poster' && !activeThread) {
      dom.threadComposeForm.classList.add('hidden');
    } else {
      dom.threadComposeForm.classList.remove('hidden');
      const needsVerification = effectiveRole === 'claimant' && !activeThread;
      dom.verificationInputWrap.classList.toggle('hidden', !needsVerification);
      dom.claimVerificationInput.required = needsVerification;
    }
  }

  function handleSendThreadMessage(e) {
    e.preventDefault();
    const item = state.items.find((i) => i.id === state.activeThreadItemId);
    if (!item || item.status === 'returned') return;

    const owner = isOwnerOf(item);
    const effectiveRole = state.activeThreadRoleOverride || (owner ? 'poster' : 'claimant');
    const text = dom.threadMessageInput.value.trim();

    if (!text) {
      dom.threadFormError.textContent = 'Please type a message before sending.';
      dom.threadFormError.classList.remove('hidden');
      return;
    }

    let thread = state.threads.find((t) => t.id === state.activeThreadId) || null;

    if (!thread) {
      if (effectiveRole !== 'claimant') {
        dom.threadFormError.textContent = 'Wait for a claimant to initiate a verification claim first.';
        dom.threadFormError.classList.remove('hidden');
        return;
      }
      const verification = dom.claimVerificationInput.value.trim();
      if (!verification) {
        dom.threadFormError.textContent = 'Please enter a verification detail (e.g., sticker, keychain color, or unique mark).';
        dom.threadFormError.classList.remove('hidden');
        return;
      }

      thread = {
        id: 'thr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        itemId: item.id,
        claimantDeviceId: state.deviceId,
        verificationDetail: verification,
        updatedAt: new Date().toISOString(),
        messages: []
      };
      state.threads.push(thread);
      state.activeThreadId = thread.id;
    }

    thread.messages.push({
      id: 'msg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      senderRole: effectiveRole,
      text,
      timestamp: new Date().toISOString()
    });
    thread.updatedAt = new Date().toISOString();

    saveThreads();
    dom.threadFormError.classList.add('hidden');
    dom.threadMessageInput.value = '';
    dom.claimVerificationInput.value = '';
    renderThreadModal();
    renderAll();
  }

  // =========================================================================
  // Mark as Returned Modal
  // =========================================================================
  function openReturnModal(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item || item.status === 'returned') return;

    state.activeReturnItemId = itemId;
    const owner = isOwnerOf(item);

    if (owner) {
      dom.returnModalBody.innerHTML = `
        <div class="return-box">
          <div class="return-item-preview">
            <strong>${escapeHtml(item.name)}</strong><br />
            <span class="field-hint">${escapeHtml(item.location)} &bull; Listing PIN: <strong>${escapeHtml(item.pin)}</strong></span>
          </div>
          <p style="margin:0;font-size:0.9rem;color:var(--text-secondary);">
            Your browser is verified as the poster of this listing. Confirming will move it to the <strong>Returned Archive</strong> with a <strong>Reunited</strong> badge.
          </p>
          <div class="modal-footer" style="margin-top:4px;">
            <button type="button" class="btn btn-ghost" data-close-modal="modal-return">Cancel</button>
            <button type="button" class="btn btn-found" id="btn-confirm-return-direct">Confirm Mark as Returned</button>
          </div>
        </div>
      `;
    } else {
      const demoHintHtml = isDemoSeedItem(item)
        ? `<div class="demo-pin-hint">
            <span>Pre-loaded demo item — test PIN: <strong>${escapeHtml(item.pin)}</strong></span>
            <button type="button" class="btn btn-sm btn-secondary" id="btn-fill-demo-pin" data-demo-pin="${escapeHtml(item.pin)}">Fill PIN</button>
          </div>`
        : '';

      dom.returnModalBody.innerHTML = `
        <form id="pin-return-form" class="return-box" novalidate>
          <div class="return-item-preview">
            <strong>${escapeHtml(item.name)}</strong><br />
            <span class="field-hint">${escapeHtml(item.location)}</span>
          </div>
          <p style="margin:0;font-size:0.875rem;color:var(--text-secondary);">
            Enter the <strong>4-digit Poster Secret PIN</strong> generated when this item was posted to mark it as returned.
          </p>
          ${demoHintHtml}
          <input
            type="password"
            inputmode="numeric"
            maxlength="4"
            id="return-pin-input"
            class="pin-verify-input"
            placeholder="••••"
            required
          />
          <p class="form-error hidden" id="return-pin-error"></p>
          <div class="modal-footer" style="margin-top:4px;">
            <button type="button" class="btn btn-ghost" data-close-modal="modal-return">Cancel</button>
            <button type="submit" class="btn btn-primary">Verify &amp; Mark Returned</button>
          </div>
        </form>
      `;
    }

    openModal(dom.modalReturn);
    const pinInput = document.getElementById('return-pin-input');
    if (pinInput) pinInput.focus();
  }

  function markItemAsReturned(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    item.status = 'returned';
    item.returnedAt = new Date().toISOString();
    saveItems();
    closeModal(dom.modalReturn);
    renderAll();
    showToast(`"${item.name}" marked as Returned & moved to Reunited Archive!`);
  }

  // =========================================================================
  // My Claims & Messages Drawer
  // =========================================================================
  function openClaimsDrawer() {
    const myThreads = getMyThreads();

    if (myThreads.length === 0) {
      dom.claimsDrawerList.innerHTML = `
        <div class="empty-state" style="padding:32px 16px;">
          <h3 style="font-size:1rem;">No active claims or messages yet</h3>
          <p style="font-size:0.85rem;margin-bottom:0;">
            Click <strong>"This is Mine"</strong> or <strong>"I Found This"</strong> on any board card to start a private verification thread, or post your own item to receive claims here.
          </p>
        </div>
      `;
    } else {
      dom.claimsDrawerList.innerHTML = myThreads
        .map((t) => {
          const item = state.items.find((i) => i.id === t.itemId);
          if (!item) return '';
          const lastMsg = t.messages[t.messages.length - 1];
          const isReturned = item.status === 'returned';
          const pill = isReturned
            ? '<span class="pill-badge pill-reunited">Reunited</span>'
            : item.type === 'lost'
            ? '<span class="pill-badge pill-lost">Lost</span>'
            : '<span class="pill-badge pill-found">Found</span>';
          const roleLabel = isOwnerOf(item) ? 'Your Listing' : 'Your Claim';

          return `
          <button
            type="button"
            class="claim-thread-card"
            data-drawer-item="${escapeHtml(item.id)}"
            data-drawer-thread="${escapeHtml(t.id)}"
          >
            <div class="claim-thread-top">
              <span class="claim-thread-title">${escapeHtml(item.name)}</span>
              ${pill}
            </div>
            <div class="claim-thread-preview">
              ${
                lastMsg
                  ? `<strong>${lastMsg.senderRole === 'poster' ? 'Poster' : 'Claimant'}:</strong> ${escapeHtml(lastMsg.text)}`
                  : `Verification: ${escapeHtml(t.verificationDetail)}`
              }
            </div>
            <div class="claim-thread-meta">
              <span>${roleLabel} &bull; ${t.messages.length} message${t.messages.length === 1 ? '' : 's'}</span>
              <span>${escapeHtml(formatWhen(t.updatedAt))}</span>
            </div>
          </button>`;
        })
        .join('');
    }

    dom.drawerClaims.classList.remove('hidden');
  }

  function closeClaimsDrawer() {
    dom.drawerClaims.classList.add('hidden');
  }

  // =========================================================================
  // Modal Open/Close Helpers
  // =========================================================================
  function openModal(backdropEl) {
    backdropEl.classList.remove('hidden');
  }

  function closeModal(backdropEl) {
    backdropEl.classList.add('hidden');
  }

  function closeAllOverlays() {
    closeModal(dom.modalPost);
    closeModal(dom.modalCompare);
    closeModal(dom.modalThread);
    closeModal(dom.modalReturn);
    closeClaimsDrawer();
  }

  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    state.theme = resolved;
    document.documentElement.setAttribute('data-theme', resolved);
    localStorage.setItem(STORAGE_KEYS.THEME, resolved);

    if (dom.btnToggleTheme && dom.themeIcon && dom.themeLabel) {
      const isLight = resolved === 'light';
      dom.themeLabel.textContent = isLight ? 'Dark' : 'Light';
      dom.btnToggleTheme.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      dom.btnToggleTheme.setAttribute('aria-pressed', String(isLight));
      dom.themeIcon.innerHTML = isLight
        ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" fill="#facc15"></path><circle cx="17.5" cy="6.5" r="1.5" fill="#facc15"></circle></svg>`
        : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="5" fill="#facc15"></circle><path d="M12 1.5v2.5M12 20v2.5M4.5 4.5l1.8 1.8M17.7 17.7l1.8 1.8M1.5 12H4M20 12h2.5M4.5 19.5l1.8-1.8M17.7 6.3l1.8-1.8" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"></path></svg>`;
    }
  }

  function loadTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    applyTheme(saved === 'light' ? 'light' : 'dark');
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  // =========================================================================
  // Event Wiring
  // =========================================================================
  function bindEvents() {
    // Header buttons
    dom.btnOpenPost.addEventListener('click', openPostModal);
    dom.btnOpenClaims.addEventListener('click', openClaimsDrawer);
    dom.btnCloseClaims.addEventListener('click', closeClaimsDrawer);
    dom.btnToggleTheme.addEventListener('click', toggleTheme);
    dom.btnResetDemo.addEventListener('click', resetDemoData);

    // Matches banner toggle
    dom.btnToggleMatches.addEventListener('click', () => {
      state.matchesExpanded = !state.matchesExpanded;
      renderAll();
    });

    // Tabs & Archive toggle
    dom.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.showArchive = false;
        state.filterTab = btn.dataset.tab;
        renderAll();
      });
    });

    dom.btnArchiveToggle.addEventListener('click', () => {
      state.showArchive = !state.showArchive;
      renderAll();
    });

    // Category & Search
    dom.filterCategory.addEventListener('change', (e) => {
      state.filterCategory = e.target.value;
      renderAll();
    });

    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderAll();
    });

    dom.btnClearSearch.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      renderAll();
      dom.searchInput.focus();
    });

    dom.btnEmptyReset.addEventListener('click', () => {
      state.showArchive = false;
      state.filterTab = 'all';
      state.filterCategory = 'all';
      state.searchQuery = '';
      dom.filterCategory.value = 'all';
      dom.searchInput.value = '';
      renderAll();
    });

    // Post modal type toggles
    dom.toggleLost.addEventListener('click', () => setPostType('lost'));
    dom.toggleFound.addEventListener('click', () => setPostType('found'));

    // Photo upload area
    dom.photoUploadArea.addEventListener('click', (e) => {
      if (e.target.closest('#btn-remove-photo')) return;
      dom.inputPhoto.click();
    });

    dom.btnRemovePhoto.addEventListener('click', (e) => {
      e.stopPropagation();
      clearUploadedPhoto();
    });

    dom.inputPhoto.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const compressed = await compressImageFile(file);
        state.uploadedPhotoDataUrl = compressed;
        dom.photoPreviewImg.src = compressed;
        dom.photoUploadPrompt.classList.add('hidden');
        dom.photoPreviewWrap.classList.remove('hidden');
        dom.postFormError.classList.add('hidden');
      } catch (err) {
        dom.postFormError.textContent = err.message || 'Could not process image.';
        dom.postFormError.classList.remove('hidden');
        clearUploadedPhoto();
      }
    });

    dom.postForm.addEventListener('submit', handlePostSubmit);

    dom.btnCopyPin.addEventListener('click', async () => {
      const pin = dom.generatedPinDisplay.textContent;
      try {
        await navigator.clipboard.writeText(pin);
        showToast(`PIN ${pin} copied to clipboard.`);
      } catch {
        showToast(`Your Poster PIN is ${pin}.`);
      }
    });

    dom.btnDonePost.addEventListener('click', () => {
      closeModal(dom.modalPost);
    });

    // Delegated clicks inside Matches Banner & Items Grid
    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close-modal]');
      if (closeTarget) {
        const modal = document.getElementById(closeTarget.dataset.closeModal);
        if (modal) closeModal(modal);
        return;
      }

      const compareBtn = e.target.closest('[data-compare-lost]');
      if (compareBtn) {
        openCompareModal(compareBtn.dataset.compareLost, compareBtn.dataset.compareFound);
        return;
      }

      const compareClaimBtn = e.target.closest('[data-compare-claim]');
      if (compareClaimBtn) {
        const id = compareClaimBtn.dataset.compareClaim;
        closeModal(dom.modalCompare);
        openThreadModal(id);
        return;
      }

      const threadBtn = e.target.closest('[data-open-thread]');
      if (threadBtn) {
        openThreadModal(threadBtn.dataset.openThread);
        return;
      }

      const returnBtn = e.target.closest('[data-open-return]');
      if (returnBtn) {
        openReturnModal(returnBtn.dataset.openReturn);
        return;
      }

      const drawerCard = e.target.closest('[data-drawer-item]');
      if (drawerCard) {
        const itemId = drawerCard.dataset.drawerItem;
        const threadId = drawerCard.dataset.drawerThread;
        closeClaimsDrawer();
        openThreadModal(itemId, threadId);
        return;
      }

      // Dynamic buttons inside Thread Modal
      if (e.target.id === 'btn-thread-mark-return') {
        const id = state.activeThreadItemId;
        closeModal(dom.modalThread);
        openReturnModal(id);
        return;
      }

      if (e.target.id === 'btn-toggle-role') {
        const item = state.items.find((i) => i.id === state.activeThreadItemId);
        if (!item) return;
        const current = state.activeThreadRoleOverride || (isOwnerOf(item) ? 'poster' : 'claimant');
        state.activeThreadRoleOverride = current === 'poster' ? 'claimant' : 'poster';
        if (state.activeThreadRoleOverride === 'claimant') {
          const ownClaim = getThreadsForItem(item.id).find((t) => t.claimantDeviceId === state.deviceId);
          state.activeThreadId = ownClaim ? ownClaim.id : null;
        } else {
          const first = getThreadsForItem(item.id)[0];
          state.activeThreadId = first ? first.id : null;
        }
        renderThreadModal();
        return;
      }

      if (e.target.id === 'btn-unlock-poster-thread') {
        const item = state.items.find((i) => i.id === state.activeThreadItemId);
        const pinInput = document.getElementById('thread-pin-input');
        if (!item || !pinInput) return;
        if (pinInput.value.trim() === item.pin) {
          state.unlockedItemIds.add(item.id);
          state.activeThreadRoleOverride = 'poster';
          const threads = getThreadsForItem(item.id);
          state.activeThreadId = threads[0] ? threads[0].id : null;
          dom.threadFormError.classList.add('hidden');
          renderThreadModal();
          renderAll();
          showToast('Poster access unlocked for this listing.');
        } else {
          dom.threadFormError.textContent = 'Incorrect 4-digit Poster PIN.';
          dom.threadFormError.classList.remove('hidden');
        }
        return;
      }

      if (e.target.id === 'btn-confirm-return-direct') {
        markItemAsReturned(state.activeReturnItemId);
        return;
      }

      if (e.target.id === 'btn-fill-demo-pin') {
        const pinInput = document.getElementById('return-pin-input');
        if (pinInput) {
          pinInput.value = e.target.dataset.demoPin || '';
          pinInput.focus();
        }
        return;
      }
    });

    // Thread dropdown change
    dom.threadRoleBar.addEventListener('change', (e) => {
      if (e.target.id === 'select-item-thread') {
        state.activeThreadId = e.target.value;
        renderThreadModal();
      }
    });

    // Thread compose submit
    dom.threadComposeForm.addEventListener('submit', handleSendThreadMessage);

    // Return PIN form submit
    dom.returnModalBody.addEventListener('submit', (e) => {
      if (e.target.id !== 'pin-return-form') return;
      e.preventDefault();
      const item = state.items.find((i) => i.id === state.activeReturnItemId);
      const pinInput = document.getElementById('return-pin-input');
      const errEl = document.getElementById('return-pin-error');
      if (!item || !pinInput || !errEl) return;

      if (pinInput.value.trim() === item.pin) {
        state.unlockedItemIds.add(item.id);
        markItemAsReturned(item.id);
      } else {
        errEl.textContent = 'Incorrect 4-digit PIN. Please check the PIN generated when this item was posted.';
        errEl.classList.remove('hidden');
        pinInput.focus();
      }
    });

    // Backdrop click to close modals/drawer
    [dom.modalPost, dom.modalCompare, dom.modalThread, dom.modalReturn].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    dom.drawerClaims.addEventListener('click', (e) => {
      if (e.target === dom.drawerClaims) closeClaimsDrawer();
    });

    // Escape key closes overlays
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllOverlays();
      }
    });
  }

  // =========================================================================
  // Boot
  // =========================================================================
  loadTheme();
  loadData();
  bindEvents();
  renderAll();
})();
