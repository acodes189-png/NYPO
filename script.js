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
    activeReturnItemId: null,
    activePosterItemId: null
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

    // Poster Modal
    modalPoster: document.getElementById('modal-poster'),
    posterSheet: document.getElementById('poster-sheet'),
    btnPrintPoster: document.getElementById('btn-print-poster'),
    btnCopyPosterLink: document.getElementById('btn-copy-poster-link'),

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
          <rect x="9.5" y="2" width="5" height="3" rx="1" fill="#0a6b5c"></rect>
          <path d="M8.5 6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2l1.2 2.2v11a2.3 2.3 0 0 1-2.3 2.3H9.6a2.3 2.3 0 0 1-2.3-2.3v-11l1.2-2.2z" fill="#0fa971"></path>
          <rect x="7.3" y="11" width="9.4" height="5" fill="#f59e0b"></rect>
          <path d="M9.5 8.2h5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"></path>
        </svg>`;
      case 'ID Cards & Wallets':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="#0a6b5c"></rect>
          <rect x="4" y="7" width="16" height="2.2" rx="1" fill="#f59e0b"></rect>
          <circle cx="7.8" cy="14" r="2.2" fill="#10b981"></circle>
          <path d="M12.2 12.6h6.5M12.2 15.6h4.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round"></path>
        </svg>`;
      case 'Electronics & Calculators':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="2" width="16" height="20" rx="2.5" fill="#0a6b5c"></rect>
          <rect x="6.5" y="4.5" width="11" height="4.5" rx="1" fill="#10b981"></rect>
          <rect x="6.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="10.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="14.5" y="11.2" width="3" height="2.6" rx="0.7" fill="#f59e0b"></rect>
          <rect x="6.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="10.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#ffffff"></rect>
          <rect x="14.5" y="15.4" width="3" height="2.6" rx="0.7" fill="#f59e0b"></rect>
        </svg>`;
      case 'Keys':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <path d="M10 10.5 19.5 2l2.5 2.5-1.6 1.6-2-2-1.4 1.4 2 2-1.8 1.8-4.2 4.2" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
          <circle cx="8" cy="16" r="5" fill="#f59e0b"></circle>
          <circle cx="7" cy="17" r="1.7" fill="#050608"></circle>
          <path d="M3.5 12.5 2 8l4.5-1.5" stroke="#0fa971" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>`;
      case 'Books & Stationery':
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="2.5" width="16" height="19" rx="2.2" fill="#0fa971"></rect>
          <path d="M4 17.5h16v2.2a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19.7v-2.2z" fill="#ffffff"></path>
          <path d="M14.5 2.5h3v7.5l-1.5-1.3-1.5 1.3V2.5z" fill="#f59e0b"></path>
          <path d="M7.5 7.5h5M7.5 11h7" stroke="#ffffff" stroke-width="2" stroke-linecap="round"></path>
        </svg>`;
      default:
        return `<svg width="36" height="36" viewBox="0 0 24 24" fill="none">
          <polygon points="12 2 21 7 12 12 3 7 12 2" fill="#f59e0b"></polygon>
          <polygon points="3 7 12 12 12 22 3 17 3 7" fill="#0fa971"></polygon>
          <polygon points="21 7 12 12 12 22 21 17 21 7" fill="#0a6b5c"></polygon>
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

  const LOCATION_STOP_WORDS = new Set([
    'floor', '1st', '2nd', '3rd', '4th', 'table', 'bench', 'desk', 'side', 'area', 'main'
  ]);

  function locationZoneMatch(locA, locB) {
    const tokA = new Set([...tokenize(locA)].filter((t) => !LOCATION_STOP_WORDS.has(t)));
    const tokB = new Set([...tokenize(locB)].filter((t) => !LOCATION_STOP_WORDS.has(t)));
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

    const nonColorShared = sharedAll.filter((t) => !COLOR_WORDS.has(t));
    if (nonColorShared.length === 0) {
      return null;
    }

    const sharedTitleNonColor = sharedTitle.filter((t) => !COLOR_WORDS.has(t));
    const sameCategory = lostItem.category === foundItem.category;

    // Prevent unrelated cross-category matches unless titles share a core noun
    if (!sameCategory && sharedTitleNonColor.length === 0) {
      return null;
    }

    let score = 0;
    const reasons = [];

    // Title keyword overlap (non-color words weighted strongly)
    score += Math.min(sharedTitleNonColor.length * 18, 42);
    // General non-color keyword overlap across name + description
    const extraShared = nonColorShared.filter((t) => !sharedTitleNonColor.includes(t));
    score += Math.min(extraShared.length * 10, 26);

    if (sharedAll.length > 0) {
      reasons.push(`Keywords: ${sharedAll.slice(0, 4).join(', ')}`);
    }

    // Category match
    if (sameCategory) {
      score += 25;
      reasons.push(`Same category (${lostItem.category})`);
    }

    // Color consistency (using title colors first, falling back to all colors)
    const lostTitleColors = extractColors(lostTitleTokens);
    const foundTitleColors = extractColors(foundTitleTokens);
    const lostColors = lostTitleColors.size > 0 ? lostTitleColors : extractColors(lostAllTokens);
    const foundColors = foundTitleColors.size > 0 ? foundTitleColors : extractColors(foundAllTokens);
    const sharedColors = [...lostColors].filter((c) => foundColors.has(c));
    if (sharedColors.length > 0) {
      score += 14;
    } else if (lostColors.size > 0 && foundColors.size > 0) {
      score -= 25;
    }

    // Location similarity (compare actual location fields)
    const locSim = locationZoneMatch(lostItem.location, foundItem.location);
    if (locSim.sharedLoc.length > 0) {
      score += Math.min(locSim.sharedLoc.length * 14, 24);
      reasons.push(`Nearby area (${locSim.sharedLoc.join(', ')})`);
    } else if (locSim.relatedZone) {
      score += 12;
      reasons.push('Nearby campus/colony zone');
    }

    const minScore = sameCategory ? 48 : 60;
    if (score < minScore) return null;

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
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l2.4 6.2L20.5 10.5l-6.1 2.3L12 19l-2.4-6.2L3.5 10.5l6.1-2.3z" fill="#f59e0b"></path></svg>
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
            </button>
            ${
              item.type === 'lost'
                ? `<button
                    type="button"
                    class="btn btn-sm btn-poster-card"
                    data-open-poster="${escapeHtml(item.id)}"
                    title="Open printable lost item flyer with QR code"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M6 9V3h12v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path>
                      <rect x="3" y="8" width="18" height="9" rx="2" fill="currentColor"></rect>
                      <rect x="6" y="13" width="12" height="8" rx="1" fill="#f59e0b"></rect>
                    </svg>
                    <span>Print / Share Poster</span>
                  </button>`
                : ''
            }`;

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
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z" fill="#0fa971"></path><circle cx="12" cy="9" r="2.6" fill="#ffffff"></circle></svg>
                <span>${escapeHtml(item.location)}</span>
              </div>
              <div class="card-meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f59e0b"></circle><path d="M12 7v5.2l3.4 2" stroke="#050608" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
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
  // Pure JS QR Code Generator (ISO/IEC 18004, Byte Mode, EC Level L, V1-V9)
  // =========================================================================
  const QR_VERSIONS = [
    { ver: 1, size: 21, dataBytes: 19, ecPerBlock: 7, blocks: 1, align: [] },
    { ver: 2, size: 25, dataBytes: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
    { ver: 3, size: 29, dataBytes: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
    { ver: 4, size: 33, dataBytes: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
    { ver: 5, size: 37, dataBytes: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
    { ver: 6, size: 41, dataBytes: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
    { ver: 7, size: 45, dataBytes: 156, ecPerBlock: 20, blocks: 2, align: [6, 22, 38] },
    { ver: 8, size: 49, dataBytes: 194, ecPerBlock: 24, blocks: 2, align: [6, 24, 42] },
    { ver: 9, size: 53, dataBytes: 232, ecPerBlock: 30, blocks: 2, align: [6, 26, 46] }
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEc(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return Array.from(buf.slice(data.length));
  }

  function encodeQrFormatBits(mask) {
    // EC level L = 01 (binary) -> 5-bit data = (1 << 3) | mask
    const data = (1 << 3) | mask;
    let d = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >> i) & 1) d ^= gen << (i - 10);
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function encodeQrVersionBits(ver) {
    let d = ver << 12;
    const gen = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((d >> i) & 1) d ^= gen << (i - 12);
    }
    return (ver << 12) | d;
  }

  function generateQrMatrix(text) {
    const encoder = new TextEncoder();
    let bytes = Array.from(encoder.encode(text));
    if (bytes.length > 230) {
      bytes = bytes.slice(0, 230);
    }

    const spec = QR_VERSIONS.find((v) => bytes.length + 2 <= v.dataBytes) || QR_VERSIONS[QR_VERSIONS.length - 1];
    const n = spec.size;

    // Build bit stream: Byte mode (0100) + 8-bit length + bytes + terminator + pad bytes
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const maxDataBits = spec.dataBytes * 8;
    for (let i = 0; i < 4 && bits.length < maxDataBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (bits.length < maxDataBits) {
      pushBits(padBytes[pIdx % 2], 8);
      pIdx++;
    }

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byteVal = 0;
      for (let j = 0; j < 8; j++) byteVal = (byteVal << 1) | bits[i + j];
      dataCodewords.push(byteVal);
    }

    // Split into blocks & compute Reed-Solomon EC
    const blockSize = spec.dataBytes / spec.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = dataCodewords.slice(b * blockSize, (b + 1) * blockSize);
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
    }

    const interleaved = [];
    for (let i = 0; i < blockSize; i++) {
      for (let b = 0; b < spec.blocks; b++) interleaved.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) interleaved.push(ecBlocks[b][i]);
    }

    const finalBits = [];
    for (const cw of interleaved) {
      for (let i = 7; i >= 0; i--) finalBits.push((cw >> i) & 1);
    }

    // Create base module matrix & reserved function mask
    const makeGrid = () => Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const base = makeGrid();
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        base[r][c] = val;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const inOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          const inFinder = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          setFunc(r, c, inFinder && (inOuter || inInner) ? 1 : 0);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment patterns
    for (const ar of spec.align) {
      for (const ac of spec.align) {
        const overlapsFinder =
          (ar <= 8 && ac <= 8) || (ar <= 8 && ac >= n - 9) || (ar >= n - 9 && ac <= 8);
        if (overlapsFinder) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            const atCenter = dr === 0 && dc === 0;
            setFunc(ar + dr, ac + dc, onEdge || atCenter ? 1 : 0);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0 ? 1 : 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // Dark module & reserve format info slots
    setFunc(n - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][n - 1 - i]) setFunc(8, n - 1 - i, 0);
      if (!isFunc[n - 1 - i][8]) setFunc(n - 1 - i, 8, 0);
    }

    // Version info for V7+
    if (spec.ver >= 7) {
      const vBits = encodeQrVersionBits(spec.ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFunc(a, n - 11 + b, bit);
        setFunc(n - 11 + b, a, bit);
      }
    }

    // Place data bits in zigzag order
    let bitIdx = 0;
    let dir = -1;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < n; step++) {
        const r = dir === -1 ? n - 1 - step : step;
        for (let k = 0; k < 2; k++) {
          const c = right - k;
          if (!isFunc[r][c]) {
            base[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
          }
        }
      }
      dir = -dir;
    }

    const maskPredicates = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    const scorePenalty = (mat) => {
      let penalty = 0;
      for (let r = 0; r < n; r++) {
        let runColor = mat[r][0];
        let runLen = 1;
        for (let c = 1; c < n; c++) {
          if (mat[r][c] === runColor) {
            runLen++;
          } else {
            if (runLen >= 5) penalty += 3 + (runLen - 5);
            runColor = mat[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
      }
      for (let c = 0; c < n; c++) {
        let runColor = mat[0][c];
        let runLen = 1;
        for (let r = 1; r < n; r++) {
          if (mat[r][c] === runColor) {
            runLen++;
          } else {
            if (runLen >= 5) penalty += 3 + (runLen - 5);
            runColor = mat[r][c];
            runLen = 1;
          }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
      }
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const sum = mat[r][c] + mat[r][c + 1] + mat[r + 1][c] + mat[r + 1][c + 1];
          if (sum === 0 || sum === 4) penalty += 3;
        }
      }
      return penalty;
    };

    let bestMat = null;
    let bestScore = Infinity;

    for (let m = 0; m < 8; m++) {
      const candidate = base.map((row) => Int8Array.from(row));
      const pred = maskPredicates[m];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!isFunc[r][c] && pred(r, c)) {
            candidate[r][c] ^= 1;
          }
        }
      }
      const fBits = encodeQrFormatBits(m);
      for (let i = 0; i < 6; i++) {
        candidate[8][i] = (fBits >> i) & 1;
        candidate[n - 1 - i][8] = (fBits >> i) & 1;
      }
      candidate[8][7] = (fBits >> 6) & 1;
      candidate[8][8] = (fBits >> 7) & 1;
      candidate[7][8] = (fBits >> 8) & 1;
      candidate[n - 7][8] = (fBits >> 6) & 1;
      for (let i = 9; i < 15; i++) {
        candidate[14 - i][8] = (fBits >> i) & 1;
      }
      for (let i = 7; i < 15; i++) {
        candidate[8][n - 15 + i] = (fBits >> i) & 1;
      }

      const pen = scorePenalty(candidate);
      if (pen < bestScore) {
        bestScore = pen;
        bestMat = candidate;
      }
    }

    return bestMat;
  }

  function generateQrCodeSvg(text) {
    const matrix = generateQrMatrix(text);
    const n = matrix.length;
    const quiet = 4;
    const total = n + quiet * 2;
    let paths = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c] === 1) {
          paths += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
        }
      }
    }
    return `<svg class="poster-qr-svg" viewBox="0 0 ${total} ${total}" width="148" height="148" role="img" aria-label="QR code linking to FindBack app">
      <rect width="${total}" height="${total}" fill="#ffffff"/>
      <g fill="#0a0a0a">${paths}</g>
    </svg>`;
  }

  function getShareableAppUrl() {
    if (window.location.origin && window.location.origin !== 'null') {
      return window.location.origin + window.location.pathname;
    }
    return window.location.href.split('#')[0].split('?')[0];
  }

  // =========================================================================
  // Printable Lost Item Poster Modal
  // =========================================================================
  function openPosterModal(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    state.activePosterItemId = itemId;
    const shareUrl = getShareableAppUrl();
    const qrSvg = generateQrCodeSvg(shareUrl);

    const mediaHtml = item.photoDataUrl
      ? `<img src="${escapeHtml(item.photoDataUrl)}" alt="${escapeHtml(item.name)}" />`
      : `<div class="poster-fallback-box">
          ${getCategoryIconSvg(item.category)}
          <span>${escapeHtml(item.category)}</span>
        </div>`;

    dom.posterSheet.innerHTML = `
      <div class="poster-banner">
        <div class="poster-banner-badge">LOST ITEM</div>
        <div class="poster-banner-sub">HAVE YOU SEEN THIS?</div>
      </div>

      <div class="poster-main">
        <div class="poster-photo-frame">
          ${mediaHtml}
        </div>

        <div class="poster-info">
          <span class="poster-category-tag">${escapeHtml(item.category)}</span>
          <h3 class="poster-item-title">${escapeHtml(item.name)}</h3>

          <div class="poster-details-grid">
            <div class="poster-detail-row">
              <span class="poster-detail-label">Last Seen Location</span>
              <span class="poster-detail-value">${escapeHtml(item.location)}</span>
            </div>
            <div class="poster-detail-row">
              <span class="poster-detail-label">Date &amp; Time Lost</span>
              <span class="poster-detail-value">${escapeHtml(formatWhen(item.when))}</span>
            </div>
          </div>

          <div class="poster-description-box">
            <span class="poster-detail-label">Description</span>
            <p>${escapeHtml(item.description)}</p>
          </div>
        </div>
      </div>

      <div class="poster-footer-strip">
        <div class="poster-qr-block" id="poster-qr-wrap">
          ${qrSvg}
        </div>
        <div class="poster-cta-block">
          <div class="poster-brand-line">
            <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path d="M32 4C18.7 4 8 14.7 8 28c0 16.5 24 32 24 32V4z" fill="#0fa971"></path>
              <path d="M32 4v56s24-15.5 24-32C56 14.7 45.3 4 32 4z" fill="#0a6b5c"></path>
              <circle cx="32" cy="27" r="13.5" fill="#ffffff"></circle>
              <circle cx="32" cy="27" r="12.2" stroke="#f59e0b" stroke-width="4.4"></circle>
              <path d="M41.2 36.2 52.5 47.5" stroke="#f59e0b" stroke-width="6.4" stroke-linecap="round"></path>
            </svg>
            <span><strong>Find</strong><strong style="color:#d97706;">Back</strong> Community Board</span>
          </div>
          <p class="poster-cta-headline">Scan the QR code to click <strong>"I Found This"</strong> and message privately.</p>
          <p class="poster-cta-url">${escapeHtml(shareUrl)}</p>
          <p class="poster-privacy-note">Privacy-first: No phone number or email required — reply securely in-app.</p>
        </div>
      </div>
    `;

    openModal(dom.modalPoster);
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
    closeModal(dom.modalPoster);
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

      const posterBtn = e.target.closest('[data-open-poster]');
      if (posterBtn) {
        openPosterModal(posterBtn.dataset.openPoster);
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
    [dom.modalPost, dom.modalCompare, dom.modalThread, dom.modalReturn, dom.modalPoster].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Poster Print & Share buttons
    dom.btnPrintPoster.addEventListener('click', () => {
      window.print();
    });

    dom.btnCopyPosterLink.addEventListener('click', async () => {
      const shareUrl = getShareableAppUrl();
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('App share link copied to clipboard.');
      } catch {
        showToast(`Share URL: ${shareUrl}`);
      }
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
