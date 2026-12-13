// Central localStorage state store (demo-only persistence)
const Store = (() => {
  const load = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const save = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      alert('Browser storage full – delete some documents.');
    }
  };

  const state = {
    users: load('tt_users', [TerraData.defaultUser]),
    user: load('tt_user', null),
    records: load('tt_records', TerraData.seedRecords),
    docs: load('tt_docs', []),
    notes: load('tt_notes', [{ id: 1, msg: 'Welcome to TerraTech (demo)', t: new Date().toISOString(), read: false }]),
    theme: load('tt_theme', 'light')
  };

  const persistAll = () => {
    save('tt_users', state.users);
    save('tt_user', state.user);
    save('tt_records', state.records);
    save('tt_docs', state.docs);
    save('tt_notes', state.notes);
    save('tt_theme', state.theme);
  };

  const today = () => new Date().toISOString().slice(0, 10);

  function addNote(msg) {
    state.notes.unshift({ id: Date.now() + Math.random(), msg, t: new Date().toISOString(), read: false });
    save('tt_notes', state.notes);
  }

  function login(email, password) {
    const found = state.users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) return 'Invalid email or password.';
    state.user = found;
    save('tt_user', state.user);
    return null;
  }

  function register({ name, email, password }) {
    if (state.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return 'An account with this email already exists.';
    }
    const newUser = {
      name,
      email,
      password,
      role: 'Land Officer',
      phone: '',
      dept: '',
      prefs: { email: true, verify: true, system: false }
    };
    state.users.push(newUser);
    state.user = newUser;
    persistAll();
    return null;
  }

  function logout() {
    state.user = null;
    save('tt_user', null);
  }

  function updateUser(patch) {
    state.user = { ...state.user, ...patch };
    state.users = state.users.map(u => (u.email === state.user.email ? state.user : u));
    save('tt_user', state.user);
    save('tt_users', state.users);
  }

  function saveRecord(rec) {
    if (rec.id) {
      state.records = state.records.map(r =>
        r.id === rec.id
          ? { ...r, ...rec, history: [...r.history, { t: today(), msg: 'Record edited by ' + state.user.name }] }
          : r
      );
      addNote('Record ' + rec.id + ' updated');
    } else {
      const id = 'LR-' + (1000 + Math.floor(Math.random() * 9000));
      state.records.unshift({
        ...rec,
        id,
        history: [{ t: today(), msg: 'Record created by ' + state.user.name + ' (demo)' }]
      });
      addNote('New record ' + id + ' added');
    }
    save('tt_records', state.records);
  }

  function deleteRecord(id) {
    state.records = state.records.filter(r => r.id !== id);
    save('tt_records', state.records);
    addNote('Record ' + id + ' deleted');
  }

  function setStatus(id, status, remark) {
    state.records = state.records.map(r =>
      r.id === id
        ? {
            ...r,
            status,
            history: [
              ...r.history,
              {
                t: today(),
                msg: `Marked ${status} (simulated) by ${state.user.name}${remark ? ': ' + remark : ''}`
              }
            ]
          }
        : r
    );
    save('tt_records', state.records);
    addNote(`${id} marked ${status}`);
  }

  function setDocs(nextDocs) {
    state.docs = nextDocs;
    save('tt_docs', state.docs);
  }

  function setNotes(nextNotes) {
    state.notes = nextNotes;
    save('tt_notes', state.notes);
  }

  function setTheme(theme) {
    state.theme = theme;
    save('tt_theme', theme);
    document.documentElement.setAttribute('data-bs-theme', theme);
  }

  // Safe HTML escaping for dynamic text
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Initialize theme immediately
  document.documentElement.setAttribute('data-bs-theme', state.theme);

  return {
    state,
    login,
    register,
    logout,
    updateUser,
    saveRecord,
    deleteRecord,
    setStatus,
    setDocs,
    setNotes,
    addNote,
    setTheme,
    esc
  };
})();
