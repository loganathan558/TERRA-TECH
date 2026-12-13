// Main application controller: Auth, Router, Modal, Shell UI
const App = (() => {
  let modalInstance = null;
  let activeCleanups = [];
  let isRegisterMode = false;

  const $ = id => document.getElementById(id);

  function registerCleanup(fn) {
    activeCleanups.push(fn);
  }

  function cleanupPage() {
    activeCleanups.forEach(fn => {
      try { fn(); } catch {}
    });
    activeCleanups = [];
  }

  function showModal(title, bodyHtml) {
    $('appModalTitle').textContent = title;
    $('appModalBody').innerHTML = bodyHtml;
    if (!modalInstance) modalInstance = new bootstrap.Modal($('appModal'));
    modalInstance.show();
  }

  function hideModal() {
    if (modalInstance) modalInstance.hide();
  }

  function parseHash() {
    const raw = (window.location.hash || '#dashboard').slice(1);
    const [path, queryStr] = raw.split('?');
    return {
      page: path || 'dashboard',
      params: new URLSearchParams(queryStr || '')
    };
  }

  function navigate(hash) {
    window.location.hash = hash;
  }

  function updateHeaderUI() {
    const { user, notes, theme } = Store.state;
    if (user) {
      $('userAvatarBtn').textContent = user.name.trim()[0].toUpperCase();
    }
    const unread = notes.filter(n => !n.read).length;
    const badge = $('unreadBadge');
    badge.textContent = unread;
    badge.classList.toggle('d-none', unread === 0);
    $('themeIcon').className = theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon';
  }

  function renderRoute() {
    cleanupPage();
    const { user } = Store.state;
    const { page, params } = parseHash();

    if (!user) {
      $('loginView').classList.remove('d-none');
      $('appShell').classList.add('d-none');
      return;
    }

    $('loginView').classList.add('d-none');
    $('appShell').classList.remove('d-none');
    updateHeaderUI();

    const validPage = Pages[page] ? page : 'dashboard';
    document.querySelectorAll('#sidebarNav .nav-link[data-page]').forEach(link => {
      link.classList.toggle('active', link.dataset.page === validPage);
    });

    Pages[validPage]($('pageContent'), params);
  }

  function setupAuthEvents() {
    const setMode = reg => {
      isRegisterMode = reg;
      $('authTitle').textContent = reg ? 'Create account' : 'Sign in';
      $('nameGroup').classList.toggle('d-none', !reg);
      $('loginExtras').classList.toggle('d-none', reg);
      $('authSubmitBtn').textContent = reg ? 'Register' : 'Login';
      $('authSwitchBtn').textContent = reg ? 'Already have an account? Sign in' : 'New here? Create account';
      ['errName', 'errEmail', 'errPassword', 'authFormMsg'].forEach(id => ($(id).textContent = ''));
    };

    $('authSwitchBtn').addEventListener('click', () => setMode(!isRegisterMode));

    $('togglePwdBtn').addEventListener('click', () => {
      const inp = $('authPassword');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      $('togglePwdBtn').innerHTML = `<i class="bi ${show ? 'bi-eye-slash' : 'bi-eye'}"></i>`;
    });

    $('forgotBtn').addEventListener('click', () => {
      const email = $('authEmail').value.trim();
      $('errEmail').textContent = '';
      $('authFormMsg').textContent = '';
      if (!TerraData.validEmail(email)) {
        $('errEmail').textContent = 'Enter your email first';
        return;
      }
      const exists = Store.state.users.some(u => u.email.toLowerCase() === email.toLowerCase());
      $('authFormMsg').className = 'small mb-2 text-success';
      $('authFormMsg').textContent = exists
        ? 'Demo: password reset link would be emailed (no email is actually sent).'
        : 'No account with that email.';
    });

    $('authForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('authName').value.trim();
      const email = $('authEmail').value.trim();
      const password = $('authPassword').value;

      let ok = true;
      $('errName').textContent = '';
      $('errEmail').textContent = '';
      $('errPassword').textContent = '';
      $('authFormMsg').textContent = '';

      if (isRegisterMode && !name) {
        $('errName').textContent = 'Name is required';
        ok = false;
      }
      if (!email) {
        $('errEmail').textContent = 'Email is required';
        ok = false;
      } else if (!TerraData.validEmail(email)) {
        $('errEmail').textContent = 'Enter a valid email address';
        ok = false;
      }
      if (!password) {
        $('errPassword').textContent = 'Password is required';
        ok = false;
      } else if (isRegisterMode && password.length < 8) {
        $('errPassword').textContent = 'Minimum 8 characters';
        ok = false;
      }

      if (!ok) return;

      const err = isRegisterMode
        ? Store.register({ name, email, password })
        : Store.login(email, password);

      if (err) {
        $('authFormMsg').className = 'small mb-2 text-danger';
        $('authFormMsg').textContent = err;
        return;
      }

      navigate('#dashboard');
      renderRoute();
    });
  }

  function setupShellEvents() {
    const sidebar = $('sidebar');
    if (window.innerWidth < 768) sidebar.classList.add('collapsed');

    $('sidebarToggleBtn').addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });

    $('sidebarNav').addEventListener('click', e => {
      if (e.target.closest('a.nav-link') && window.innerWidth < 768) {
        sidebar.classList.add('collapsed');
      }
    });

    $('globalSearchForm').addEventListener('submit', e => {
      e.preventDefault();
      const q = $('globalSearchInput').value.trim();
      navigate('#records?q=' + encodeURIComponent(q));
    });

    $('themeToggleBtn').addEventListener('click', () => {
      Store.setTheme(Store.state.theme === 'dark' ? 'light' : 'dark');
      updateHeaderUI();
      if (parseHash().page === 'settings') renderRoute();
    });

    const doLogout = () => {
      Store.logout();
      navigate('#login');
      renderRoute();
    };
    $('sidebarLogoutBtn').addEventListener('click', doLogout);
    $('menuLogoutBtn').addEventListener('click', doLogout);
  }

  function init() {
    setupAuthEvents();
    setupShellEvents();
    window.addEventListener('hashchange', renderRoute);
    renderRoute();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { navigate, showModal, hideModal, updateHeaderUI, registerCleanup };
})();
