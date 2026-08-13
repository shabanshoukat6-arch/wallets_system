/**
 * assets/js/pages/register.js
 */
(function () {
  window.WalletAuth.redirectIfAuthenticated();

  function setFieldError(id, show) {
    const err = document.querySelector(`[data-error-for="${id}"]`);
    if (err) err.classList.toggle('show', !!show);
  }

  const form = document.getElementById('registerForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const terms = document.getElementById('terms').checked;

    let valid = true;
    setFieldError('fullName', !name); if (!name) valid = false;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    setFieldError('email', !emailOk); if (!emailOk) valid = false;
    const pwOk = password.length >= 8;
    setFieldError('password', !pwOk); if (!pwOk) valid = false;
    const matchOk = password === confirmPassword && confirmPassword.length > 0;
    setFieldError('confirmPassword', !matchOk); if (!matchOk) valid = false;
    if (!terms) { window.WalletToast.show({ type: 'warning', title: 'Accept the terms', message: 'Please agree to the Terms of Service to continue.' }); valid = false; }
    if (!valid) return;

    const btn = document.getElementById('registerSubmit');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating account…';

    try {
      // RegisterSerializer accepts exactly: name, email, password.
      // Response: { success, user, tokens: { access, refresh } }.
      const res = await window.WalletApi.register({ name, email, password });
      window.WalletToast.show({ type: 'success', title: 'Account created', message: 'You can now sign in.' });
      if (res && res.tokens && res.tokens.access) {
        window.WalletAuth.setSession({ token: res.tokens.access, refreshToken: res.tokens.refresh, user: res.user });
        window.location.href = 'dashboard.html';
      } else {
        setTimeout(() => { window.location.href = 'login.html'; }, 700);
      }
    } catch (err) {
      window.WalletToast.apiError(err, 'Registration failed');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Create account';
    }
  });
})();
