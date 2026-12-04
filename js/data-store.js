(() => {
  const KEYS = { account: 'climaGestaoUser', accounts: 'gestaoClaraAccounts', session: 'climaGestaoSession', demo: 'climaGestaoDemoAccount' };
  const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const today = localDate(new Date());
  const dayOffset = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return localDate(date); };

  const emptySettings = () => ({
    modules: { contacts: true, catalog: true, operations: true, tasks: true, finance: true, reports: true },
    contactCategories: ['Cliente', 'Fornecedor', 'Parceiro', 'Colaborador', 'Outro'],
    catalogCategories: ['Produto', 'Serviço', 'Material', 'Recurso', 'Outro'],
    operationTypes: ['Pedido', 'Projeto', 'Atendimento', 'Contrato', 'Processo interno', 'Outro'],
    operationStatuses: ['A iniciar', 'Em andamento', 'Aguardando', 'Concluída', 'Cancelada'],
    financeCategories: ['Vendas', 'Serviços', 'Pessoal', 'Fornecedores', 'Operacional', 'Impostos', 'Outro'],
  });

  const demoDefaults = {
    schemaVersion: 2, name: 'Alex Costa', company: 'Horizonte Soluções', cnpj: '', phone: '(11) 99999-0000', email: 'demo@gestaoclara.com',
    contacts: [
      { id: 'demo-contact-1', name: 'Marina Oliveira', category: 'Cliente', email: 'marina@example.com', phone: '(11) 98888-1234', document: '', address: '', notes: '', createdAt: new Date().toISOString() },
      { id: 'demo-contact-2', name: 'Ponto Norte Comércio', category: 'Fornecedor', email: 'contato@example.com', phone: '(11) 97777-4567', document: '', address: '', notes: '', createdAt: new Date().toISOString() },
      { id: 'demo-contact-3', name: 'Rafael Lima', category: 'Colaborador', email: 'rafael@example.com', phone: '', document: '', address: '', notes: '', createdAt: new Date().toISOString() },
    ],
    catalog: [
      { id: 'demo-item-1', name: 'Consultoria inicial', category: 'Serviço', code: 'SER-001', price: 450, unit: 'projeto', description: '' },
      { id: 'demo-item-2', name: 'Kit de materiais', category: 'Produto', code: 'PRD-002', price: 180, unit: 'unidade', description: '' },
    ],
    operations: [
      { id: 'demo-op-1', title: 'Projeto de implantação', type: 'Projeto', contactId: 'demo-contact-1', responsible: 'Alex Costa', createdAt: dayOffset(-4), dueDate: dayOffset(5), status: 'Em andamento', value: 2400, description: 'Etapa de planejamento' },
      { id: 'demo-op-2', title: 'Pedido #1048', type: 'Pedido', contactId: 'demo-contact-2', responsible: 'Alex Costa', createdAt: dayOffset(-2), dueDate: dayOffset(2), status: 'Aguardando', value: 680, description: '' },
      { id: 'demo-op-3', title: 'Reunião de alinhamento', type: 'Atendimento', contactId: 'demo-contact-1', responsible: 'Rafael Lima', createdAt: today, dueDate: today, status: 'A iniciar', value: 0, description: '' },
    ],
    tasks: [
      { id: 'demo-task-1', title: 'Enviar proposta revisada', date: dayOffset(1), time: '10:00', responsible: 'Alex Costa', priority: 'Alta', status: 'Pendente', contactId: 'demo-contact-1', operationId: 'demo-op-1', description: '' },
      { id: 'demo-task-2', title: 'Conferir entrega', date: dayOffset(2), time: '14:30', responsible: 'Rafael Lima', priority: 'Normal', status: 'Pendente', contactId: 'demo-contact-2', operationId: 'demo-op-2', description: '' },
    ],
    transactions: [
      { id: 'demo-tx-1', title: 'Projeto de implantação', type: 'income', category: 'Serviços', amount: 1200, date: dayOffset(-3), dueDate: dayOffset(-3), status: 'paid', contactId: 'demo-contact-1', operationId: 'demo-op-1', notes: '' },
      { id: 'demo-tx-2', title: 'Materiais de escritório', type: 'expense', category: 'Operacional', amount: 235, date: dayOffset(-2), dueDate: dayOffset(-2), status: 'paid', contactId: 'demo-contact-2', operationId: '', notes: '' },
      { id: 'demo-tx-3', title: 'Parcela do projeto', type: 'income', category: 'Serviços', amount: 1200, date: dayOffset(4), dueDate: dayOffset(4), status: 'pending', contactId: 'demo-contact-1', operationId: 'demo-op-1', notes: '' },
      { id: 'demo-tx-4', title: 'Assinatura de software', type: 'expense', category: 'Operacional', amount: 89.9, date: dayOffset(6), dueDate: dayOffset(6), status: 'pending', contactId: '', operationId: '', notes: '' },
    ],
    settings: emptySettings(),
  };

  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  function normalize(account) {
    if (!account || typeof account !== 'object') return null;
    if (!Array.isArray(account.contacts)) account.contacts = Array.isArray(account.clients) ? account.clients.map((client) => ({ ...client, category: client.category || 'Cliente' })) : [];
    for (const collection of ['catalog', 'operations', 'tasks', 'transactions']) if (!Array.isArray(account[collection])) account[collection] = [];
    account.settings = { ...emptySettings(), ...(account.settings || {}), modules: { ...emptySettings().modules, ...(account.settings?.modules || {}) } };
    for (const key of ['contactCategories', 'catalogCategories', 'operationTypes', 'operationStatuses', 'financeCategories']) if (!Array.isArray(account.settings[key])) account.settings[key] = emptySettings()[key];
    return account;
  }
  function isDemo() { return localStorage.getItem(KEYS.session) === 'demo'; }
  function getRegisteredAccount(email) {
    const legacy = read(KEYS.account);
    const session = localStorage.getItem(KEYS.session) || '';
    const requestedEmail = String(email || (session.startsWith('account:') ? session.slice(8) : '') || legacy?.email || '').toLowerCase();
    const accounts = read(KEYS.accounts);
    if (requestedEmail && accounts && typeof accounts === 'object' && accounts[requestedEmail]) return normalize(accounts[requestedEmail]);
    if (legacy && (!requestedEmail || String(legacy.email || '').toLowerCase() === requestedEmail)) return normalize(legacy);
    return null;
  }
  function getDemoAccount() {
    const saved = read(KEYS.demo);
    const account = normalize(saved || JSON.parse(JSON.stringify(demoDefaults)));
    if (saved) {
      if (/clima|ar\s+clima/i.test(account.company || '')) { account.company = 'Horizonte Soluções'; account.cnpj = ''; }
      if (!account.contacts.length) account.contacts = JSON.parse(JSON.stringify(demoDefaults.contacts));
      for (const key of ['catalog', 'operations', 'tasks', 'transactions']) {
        if (!account[key].length) account[key] = JSON.parse(JSON.stringify(demoDefaults[key]));
      }
      const firstContact = account.contacts[0]?.id;
      if (firstContact) {
        account.operations.forEach((item) => { if (!account.contacts.some((contact) => contact.id === item.contactId)) item.contactId = firstContact; });
        account.tasks.forEach((item) => { if (!account.contacts.some((contact) => contact.id === item.contactId)) item.contactId = firstContact; });
        account.transactions.forEach((item) => { if (!account.contacts.some((contact) => contact.id === item.contactId)) item.contactId = firstContact; });
      }
      account.schemaVersion = 2;
      localStorage.setItem(KEYS.demo, JSON.stringify(account));
    }
    return account;
  }
  function getActiveAccount() { return isDemo() ? getDemoAccount() : getRegisteredAccount(); }
  function saveActiveAccount(account) { if (isDemo()) localStorage.setItem(KEYS.demo, JSON.stringify(normalize(account))); else saveRegisteredAccount(account); }
  function update(mutator) { const account = getActiveAccount(); if (!account) return; mutator(account); saveActiveAccount(account); }

  window.APP_CONFIG = { brand: 'Gestão Clara' };
  window.AccountStore = {
    getRegisteredAccount, getActiveAccount, isDemo,
    getCollection(name) { return getActiveAccount()?.[name] || []; },
    saveCollection(name, records) { update((account) => { account[name] = records; }); },
    saveRegisteredAccount(account) {
      const saved = normalize(account), email = String(saved.email || '').toLowerCase();
      const accounts = read(KEYS.accounts) || {};
      if (email) accounts[email] = saved;
      localStorage.setItem(KEYS.accounts, JSON.stringify(accounts));
      localStorage.setItem(KEYS.account, JSON.stringify(saved));
    },
    saveActiveProfile(profile) { update((account) => { Object.assign(account, profile); }); },
    saveSettings(settings) { update((account) => { account.settings = settings; }); },
    startSession(type = 'account', email = '') { localStorage.setItem(KEYS.session, type === 'demo' ? 'demo' : `account:${String(email).toLowerCase()}`); if (type === 'demo' && !read(KEYS.demo)) localStorage.setItem(KEYS.demo, JSON.stringify(demoDefaults)); },
    hasSession() { const session = localStorage.getItem(KEYS.session) || ''; return session === 'demo' || session === 'authenticated' || session.startsWith('account:'); },
    logout() { localStorage.removeItem(KEYS.session); },
  };
})();
