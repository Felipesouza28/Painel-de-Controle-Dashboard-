function getUser(email) { return AccountStore.getRegisteredAccount(email); }
function saveUser(user) { AccountStore.saveRegisteredAccount(user); }
function showMessage(element, message, type = '') { if (!element) return; element.textContent = message; element.className = `form-message ${type}`.trim(); }
function onlyDigits(value) { return value.replace(/\D/g, ''); }
function formatDocument(value) {
  const digits = onlyDigits(value).slice(0, 14);
  if (digits.length <= 11) return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  return digits.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3/$4').replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, '$1.$2.$3/$4-$5');
}
function formatPhone(value) {
  const digits = onlyDigits(value).slice(0, 11);
  return digits.length > 10 ? digits.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2') : digits.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
}
function setupPasswordToggles() {
  document.querySelectorAll('.password-toggle').forEach((button) => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.target); if (!input) return;
    const showing = input.type === 'text'; input.type = showing ? 'password' : 'text'; button.textContent = showing ? 'Mostrar' : 'Ocultar';
    button.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
  }));
}
function setupLogin() {
  const form = document.getElementById('loginForm'); if (!form) return;
  const email = document.getElementById('loginEmail'), password = document.getElementById('loginPassword'), message = document.getElementById('loginMessage');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const normalizedEmail = email.value.trim().toLowerCase();
    const user = getUser(normalizedEmail);
    if (!user) { showMessage(message, 'Nenhuma conta encontrada. Crie sua conta para continuar.'); return; }
    if (password.value !== user.password) { showMessage(message, 'E-mail ou senha incorretos.'); return; }
    AccountStore.startSession('account', normalizedEmail); window.location.href = 'dashboard.html';
  });
  document.getElementById('demoLogin')?.addEventListener('click', () => { AccountStore.startSession('demo'); window.location.href = 'dashboard.html'; });
}
function setupRegister() {
  const form = document.getElementById('registerForm'); if (!form) return;
  const name = document.getElementById('registerName'), company = document.getElementById('registerCompany'), documentField = document.getElementById('registerDocument'), phone = document.getElementById('registerPhone'), email = document.getElementById('registerEmail'), industry = document.getElementById('registerIndustry'), password = document.getElementById('registerPassword'), confirmation = document.getElementById('registerPasswordConfirm'), message = document.getElementById('registerMessage');
  documentField?.addEventListener('input', () => { documentField.value = formatDocument(documentField.value); });
  phone?.addEventListener('input', () => { phone.value = formatPhone(phone.value); });
  form.addEventListener('submit', (event) => {
    event.preventDefault(); if (!form.reportValidity()) return;
    const normalizedEmail = email.value.trim().toLowerCase(), documentDigits = onlyDigits(documentField.value);
    if (!name.value.trim() || !company.value.trim() || !normalizedEmail || !password.value) { showMessage(message, 'Preencha os campos obrigatórios.'); return; }
    if (documentDigits && ![11, 14].includes(documentDigits.length)) { showMessage(message, 'CPF ou CNPJ deve ter 11 ou 14 dígitos.'); return; }
    if (password.value.length < 6) { showMessage(message, 'A senha precisa ter pelo menos 6 caracteres.'); return; }
    if (password.value !== confirmation.value) { showMessage(message, 'As senhas não coincidem.'); return; }
    if (AccountStore.getRegisteredAccount(normalizedEmail)) { showMessage(message, 'Já existe uma conta com este e-mail neste navegador.'); return; }
    const user = { name: name.value.trim(), company: company.value.trim(), cnpj: documentField.value.trim(), industry: industry.value.trim(), phone: phone.value.trim(), email: normalizedEmail, password: password.value, contacts: [], catalog: [], operations: [], tasks: [], transactions: [], settings: null };
    saveUser(user); AccountStore.logout(); showMessage(message, 'Conta criada. Você já pode entrar com seus dados.', 'success');
    setTimeout(() => { window.location.href = 'index.html'; }, 800);
  });
}
document.querySelectorAll('[data-brand]').forEach((node) => { node.textContent = window.APP_CONFIG.brand; });
document.title = `${window.APP_CONFIG.brand} — Acesso`;
setupPasswordToggles(); setupLogin(); setupRegister();
