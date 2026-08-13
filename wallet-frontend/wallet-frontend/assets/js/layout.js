/**
 * assets/js/layout.js
 * Renders the shared app shell (sidebar + topbar + footer) into any page
 * that includes a <div id="app-shell" data-page="..." data-title="...">
 * placeholder.
 *
 * Keeps navigation, branding and the theme/font switcher
 * defined in exactly one place.
 */
(function () {
  const cfg = window.WALLET_CONFIG;

  const CUSTOMER_NAV = [
    { section: 'Overview' },

    {
      href: 'dashboard.html',
      icon: 'fa-gauge-high',
      label: 'Dashboard',
      key: 'dashboard'
    },

    {
      href: 'wallet.html',
      icon: 'fa-wallet',
      label: 'My Wallets',
      key: 'wallet'
    },

    { section: 'Move Money' },

    {
      href: 'deposit.html',
      icon: 'fa-arrow-down',
      label: 'Deposit',
      key: 'deposit'
    },

    {
      href: 'withdraw.html',
      icon: 'fa-arrow-up',
      label: 'Withdraw',
      key: 'withdraw'
    },

    {
      href: 'transfer.html',
      icon: 'fa-right-left',
      label: 'Transfer',
      key: 'transfer'
    },

    { section: 'Activity' },

    {
      href: 'transactions.html',
      icon: 'fa-receipt',
      label: 'Transactions',
      key: 'transactions'
    },

    {
      href: 'notifications.html',
      icon: 'fa-bell',
      label: 'Notifications',
      key: 'notifications'
    },

    { section: 'Account' },

    {
      href: 'profile.html',
      icon: 'fa-user-gear',
      label: 'Profile & Settings',
      key: 'profile'
    },

    {
      href: 'about.html',
      icon: 'fa-circle-question',
      label: 'Help / About',
      key: 'about'
    }
  ];

  const ADMIN_NAV = [
    { section: 'Administration' },

    {
      href: 'admin.html',
      icon: 'fa-chart-line',
      label: 'Admin Dashboard',
      key: 'admin'
    },

    {
      href: 'admin-users.html',
      icon: 'fa-users',
      label: 'Users',
      key: 'admin-users'
    },

    {
      href: 'admin-wallets.html',
      icon: 'fa-building-columns',
      label: 'Wallet Management',
      key: 'admin-wallets'
    },

    {
      href: 'admin-failed-transactions.html',
      icon: 'fa-triangle-exclamation',
      label: 'Failed Transactions',
      key: 'admin-failed'
    },

    {
      href: 'admin-balance-adjustment.html',
      icon: 'fa-scale-balanced',
      label: 'Balance Adjustment',
      key: 'admin-balance'
    },

    {
      href: 'admin-wallet-config.html',
      icon: 'fa-sliders',
      label: 'Limits & Config',
      key: 'admin-config'
    }
  ];

  /**
   * Render one navigation item.
   */
  function navItemHtml(item, activeKey) {
    if (item.section) {
      return `
        <div class="nav-section-label">
          ${item.section}
        </div>
      `;
    }

    const active = item.key === activeKey ? ' active' : '';

    return `
      <a class="nav-link${active}" href="${item.href}">
        <i class="fa-solid ${item.icon}"></i>
        <span>${item.label}</span>
      </a>
    `;
  }

  /**
   * Render the complete application shell.
   */
  function render() {
    const shell = document.getElementById('app-shell');

    if (!shell) {
      return;
    }

    /*
     * IMPORTANT FIX:
     *
     * The CSS uses:
     *
     * .app-shell {
     *     display: grid;
     *     grid-template-columns: 264px 1fr;
     * }
     *
     * HTML pages use:
     *
     * <div id="app-shell">
     *
     * Therefore we must add the CSS class "app-shell"
     * to the existing #app-shell element.
     *
     * Without this class, the sidebar can occupy the page
     * incorrectly and the main content may appear blank/off-screen.
     */
    shell.classList.add('app-shell');

    const activeKey = shell.dataset.page || '';
    const title = shell.dataset.title || cfg.APP_SHORT;
    const subtitle = shell.dataset.subtitle || '';

    const user = window.WalletAuth.getUser() || {};
    const isAdmin = window.WalletAuth.isAdmin();

    /*
     * Customer navigation
     */
    const customerNavHtml = CUSTOMER_NAV
      .map((item) => navItemHtml(item, activeKey))
      .join('');

    /*
     * Admin navigation
     */
    const adminNavHtml = isAdmin
      ? ADMIN_NAV
          .map((item) => navItemHtml(item, activeKey))
          .join('')
      : '';

    /*
     * Render application shell.
     */
    shell.innerHTML = `
      <div class="sidebar-backdrop" data-drawer-close></div>

      <aside class="sidebar" id="sidebarEl">

        <!-- Brand -->
        <div class="sidebar-brand">

          <div class="mark">
            ${(cfg.APP_SHORT || 'W').slice(0, 1)}
          </div>

          <div>
            <div class="name">
              ${cfg.APP_NAME}
            </div>

            <div class="tag">
              ${isAdmin ? 'Admin console' : 'Customer wallet'}
            </div>
          </div>

        </div>

        <!-- Navigation -->
        <nav>
          ${customerNavHtml}
          ${adminNavHtml}
        </nav>

        <!-- Sidebar Footer -->
        <div class="sidebar-footer">

          <a href="#" class="nav-link" id="logoutBtn">
            <i class="fa-solid fa-arrow-right-from-bracket"></i>
            <span>Sign out</span>
          </a>

          <div class="dev-credit">
            <b>${cfg.DEVELOPED_BY}</b>
            Developed by
          </div>

        </div>

      </aside>

      <!-- Main application area -->
      <div class="app-main">

        <!-- Topbar -->
        <header class="topbar">

          <button
            class="hamburger"
            id="hamburgerBtn"
            aria-label="Open navigation menu"
          >
            <i class="fa-solid fa-bars"></i>
          </button>

          <div>
            <p class="page-title">
              ${title}
            </p>

            ${
              subtitle
                ? `<p class="page-sub">${subtitle}</p>`
                : ''
            }
          </div>

          <div class="topbar-actions">

            <!-- Theme -->
            <div
              class="theme-switcher-wrap"
              style="position: relative;"
            >
              <button
                class="icon-btn"
                id="themeBtn"
                aria-label="Change theme and font"
                title="Appearance"
              >
                <i class="fa-solid fa-palette"></i>
              </button>
            </div>

            <!-- Notifications -->
            <button
              class="icon-btn"
              id="notifBtn"
              aria-label="Notifications"
              title="Notifications"
              onclick="window.location.href='notifications.html'"
            >
              <i class="fa-solid fa-bell"></i>
              <span
                class="dot"
                id="notifDot"
                style="display: none;"
              ></span>
            </button>

            <!-- User -->
            <div
              class="avatar-chip"
              onclick="window.location.href='profile.html'"
            >

              <div class="av">
                ${window.WalletUtils.initials(
                  user.fullName ||
                  user.name ||
                  user.email
                )}
              </div>

              <div>

                <div class="who">
                  ${window.WalletUtils.escapeHtml(
                    user.fullName ||
                    user.name ||
                    'Guest'
                  )}
                </div>

                <div class="role">
                  ${isAdmin ? 'Administrator' : 'Customer'}
                </div>

              </div>

            </div>

          </div>

        </header>

        <!-- Page Content -->
        <main
          class="content"
          id="pageContent"
        ></main>

        <!-- Footer -->
        <div class="brand-footer-line">
          ${cfg.APP_NAME}
          &middot;
          Developed by
          <b>${cfg.DEVELOPED_BY}</b>
        </div>

      </div>
    `;

    /*
     * Attach all interactive events.
     */
    wireEvents();
  }

  /**
   * Wire sidebar, logout and theme events.
   */
  function wireEvents() {
    const sidebar = document.getElementById('sidebarEl');
    const hamburger = document.getElementById('hamburgerBtn');
    const backdrop = document.querySelector('[data-drawer-close]');

    /*
     * Mobile sidebar open.
     */
    hamburger?.addEventListener('click', () => {
      sidebar?.classList.add('open');
      backdrop?.classList.add('open');
    });

    /*
     * Mobile sidebar close.
     */
    backdrop?.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    });

    /*
     * Logout.
     */
    document
      .getElementById('logoutBtn')
      ?.addEventListener('click', (e) => {
        e.preventDefault();

        window.WalletConfirm.open({
          title: 'Sign out?',
          message:
            'You will need to sign in again to access your wallet.',
          confirmLabel: 'Sign out',
          variant: 'danger',

          onConfirm: () => {
            window.WalletAuth.logout();
          }
        });
      });

    /*
     * Theme switcher.
     */
    document
      .getElementById('themeBtn')
      ?.addEventListener('click', () => {
        window.WalletThemePanel.toggle();
      });
  }

  /**
   * Move page-specific HTML into the dynamically created
   * #pageContent container.
   *
   * Some pages may contain:
   *
   * <div id="page-content-stash">
   *     ...
   * </div>
   *
   * This function moves that content into:
   *
   * <main id="pageContent">
   */
  function movePageBody() {
    const stash = document.getElementById(
      'page-content-stash'
    );

    const target = document.getElementById(
      'pageContent'
    );

    if (stash && target) {
      target.innerHTML = stash.innerHTML;
    }
  }

  /**
   * Initialize layout after DOM is ready.
   */
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      render();

      movePageBody();

      /*
       * Let individual pages know that the shared
       * wallet layout has finished rendering.
       */
      document.dispatchEvent(
        new CustomEvent('walletlayoutready')
      );
    }
  );

  /*
   * Public API.
   */
  window.WalletLayout = {
    render,
    CUSTOMER_NAV,
    ADMIN_NAV
  };

})();