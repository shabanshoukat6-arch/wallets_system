/**
 * assets/js/pages/login.js
 */
(function () {
  window.WalletAuth.redirectIfAuthenticated();

  const params = new URLSearchParams(window.location.search);
  if (params.get('expired')) {
    document.getElementById('expiredNotice').style.display = 'flex';
  }

  document.getElementById('togglePw')?.addEventListener('click', (e) => {
    const input = document.getElementById('password');
    const icon = e.currentTarget.querySelector('i');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    icon.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  });

  function setFieldError(id, show) {
    const wrap = document.getElementById(id).closest('div');
    const err = document.querySelector(`[data-error-for="${id}"]`);
    if (err) err.classList.toggle('show', !!show);
  }

  const form = document.getElementById('loginForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setFieldError('email', true); valid = false; } else setFieldError('email', false);
    if (!password) { setFieldError('password', true); valid = false; } else setFieldError('password', false);
    if (!valid) return;

    const btn = document.getElementById('loginSubmit');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in…';

    try {
      // SimpleJWT's TokenObtainPairView returns { access, refresh, user }
      // directly — no "success" wrapper.
      const res = await window.WalletApi.login(email, password);
      window.WalletAuth.setSession({
        token: res.access,
        refreshToken: res.refresh,
        user: res.user,
      });
      window.WalletToast.show({ type: 'success', title: 'Welcome back', message: 'You have signed in successfully.' });
      const next = params.get('next');
      const isAdmin = res.user && (res.user.role === 'ADMIN' || res.user.role === 'admin');
      window.location.href = next || (isAdmin ? 'admin.html' : 'dashboard.html');
    } catch (err) {
      window.WalletToast.apiError(err, 'Sign-in failed');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign in';
    }
  });
})();
