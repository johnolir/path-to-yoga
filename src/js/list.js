// Списъкът с чакащи. shortcut: rien n'est envoyé ; à brancher sur un vrai service quand Никол aura validé le cours.
export function startList(t) {
  const form = document.querySelector('[data-list]');
  if (!form) return;
  const error = form.querySelector('[data-list-error]'), done = document.querySelector('[data-list-done]'), { email, consent } = form.elements;
  const check = () => {
    const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    email.setAttribute('aria-invalid', bad); consent.setAttribute('aria-invalid', !bad && !consent.checked);
    return bad ? [email, t.badEmail] : consent.checked ? null : [consent, t.noConsent];
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const wrong = check();
    error.textContent = wrong?.[1] ?? '';
    if (wrong) return wrong[0].focus();
    form.hidden = true; done.hidden = false; done.focus();
  });
}
