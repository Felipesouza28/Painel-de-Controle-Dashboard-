(() => {
  const store = window.AccountStore;
  const collections = ['contacts', 'catalog', 'operations', 'tasks', 'transactions'];
  const titles = { contacts: 'contato', catalog: 'item do catálogo', operations: 'operação', tasks: 'tarefa', transactions: 'lançamento' };
  const moduleLabels = { contacts: 'Contatos', catalog: 'Catálogo', operations: 'Operações', tasks: 'Tarefas e agenda', finance: 'Financeiro', reports: 'Relatórios' };
  const pageNames = { dashboard: 'Visão geral', contacts: 'Contatos', catalog: 'Catálogo', operations: 'Operações', tasks: 'Tarefas e agenda', finance: 'Financeiro', reports: 'Relatórios', settings: 'Configurações' };
  const field = (name) => document.getElementById(name);
  const account = () => store.getActiveAccount();
  const records = (name) => store.getCollection(name);
  const save = (name, items) => store.saveCollection(name, items);
  let currentPage = 'dashboard';
  let editId = null;
  let activeCollection = null;
  let shownMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let selectedTaskDay = '';
  let lastFocusedElement = null;
  let toastTimer;

  const escapeText = (value) => String(value ?? '');
  const currency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
  const dateValue = (value) => value ? String(value).slice(0, 10) : '';
  const dateLabel = (value) => {
    const [year, month, day] = dateValue(value).split('-').map(Number);
    return year && month && day ? new Intl.DateTimeFormat('pt-BR').format(new Date(year, month - 1, day)) : '—';
  };
  const normalize = (value) => String(value || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const slug = (value) => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const today = () => localDate(new Date());
  const id = () => window.crypto?.randomUUID?.() || `reg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const contactName = (contactId) => records('contacts').find((item) => item.id === contactId)?.name || '—';
  const operationName = (operationId) => records('operations').find((item) => item.id === operationId)?.title || '—';
  const initials = (text) => String(text || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  function toast(message) {
    const node = field('toast'); node.textContent = message; node.classList.add('is-visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('is-visible'), 2600);
  }
  function showPage(page) {
    if (!pageNames[page]) return;
    currentPage = page;
    document.querySelectorAll('.page').forEach((node) => node.classList.toggle('is-visible', node.id === page));
    document.querySelectorAll('[data-page]').forEach((node) => node.classList.toggle('is-active', node.dataset.page === page));
    field('breadcrumbCurrent').textContent = pageNames[page];
    document.title = `${pageNames[page]} — ${window.APP_CONFIG.brand}`;
    field('sidebar').classList.remove('is-open');
    history.replaceState(null, '', `#${page}`);
    if (page === 'tasks') renderCalendar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function addCell(row, text, className = '') { const td = el('td', className, text); row.append(td); return td; }
  function addActions(row, collection, item) {
    const td = el('td'); const group = el('div', 'row-actions');
    for (const [action, label] of [['edit', 'Editar'], ['delete', 'Excluir']]) {
      const button = el('button', 'row-action', label); button.type = 'button'; button.dataset.action = action; button.dataset.collection = collection; button.dataset.id = item.id; group.append(button);
    }
    td.append(group); row.append(td);
  }
  function addPill(row, text, classPrefix = 'status') {
    const td = el('td'); const pill = el('span', `status-pill ${classPrefix}-${slug(text)}`, text || '—'); td.append(pill); row.append(td);
  }
  function matchesFilter(collection, item) {
    const query = normalize(document.querySelector(`[data-search="${collection}"]`)?.value.trim());
    const filter = document.querySelector(`[data-filter="${collection}"]`)?.value || '';
    const haystack = normalize(Object.values(item).join(' '));
    if (query && !haystack.includes(query)) return false;
    if (!filter) return true;
    if (collection === 'contacts' || collection === 'catalog') return item.category === filter;
    if (collection === 'operations') return item.status === filter;
    if (collection === 'transactions') return item.type === filter;
    return true;
  }
  function renderContacts() {
    const body = field('contactsRows'); body.replaceChildren();
    const list = records('contacts').filter((item) => matchesFilter('contacts', item));
    list.forEach((item) => {
      const row = el('tr'); const first = addCell(row, ''); const contact = el('div', 'contact-cell'); contact.append(el('span', 'contact-avatar', initials(item.name)));
      const copy = el('span'); copy.append(el('strong', '', item.name)); if (item.document) copy.append(el('small', '', item.document)); contact.append(copy); first.append(contact);
      addPill(row, item.category || 'Outro', 'category'); addCell(row, item.phone || '—'); addCell(row, item.email || '—'); addActions(row, 'contacts', item); body.append(row);
    });
    field('contactsEmpty').hidden = list.length > 0;
    updateSelectFilter('contacts', 'contactCategories', 'Todas as categorias');
  }
  function renderCatalog() {
    const body = field('catalogRows'); body.replaceChildren();
    const list = records('catalog').filter((item) => matchesFilter('catalog', item));
    list.forEach((item) => { const row = el('tr'); addCell(row, item.name); addPill(row, item.category || 'Outro', 'category'); addCell(row, item.code || '—'); addCell(row, item.unit || '—'); addCell(row, currency(item.price)); addActions(row, 'catalog', item); body.append(row); });
    field('catalogEmpty').hidden = list.length > 0;
    updateSelectFilter('catalog', 'catalogCategories', 'Todas as categorias');
  }
  function renderOperations() {
    const body = field('operationsRows'); body.replaceChildren();
    const list = records('operations').filter((item) => matchesFilter('operations', item));
    list.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    list.forEach((item) => { const row = el('tr'); const primary = addCell(row, ''); primary.append(el('strong', '', item.title)); if (item.description) primary.append(el('small', '', item.description)); addCell(row, item.type || 'Outro'); addCell(row, contactName(item.contactId)); addCell(row, item.responsible || '—'); addCell(row, dateLabel(item.dueDate)); addPill(row, item.status || 'A iniciar'); addCell(row, Number(item.value) ? currency(item.value) : '—'); addActions(row, 'operations', item); body.append(row); });
    field('operationsEmpty').hidden = list.length > 0;
    updateSelectFilter('operations', 'operationStatuses', 'Todos os status');
  }
  function renderTransactions() {
    const body = field('transactionsRows'); body.replaceChildren();
    const list = records('transactions').filter((item) => matchesFilter('transactions', item)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    list.forEach((item) => { const row = el('tr'); const first = addCell(row, ''); first.append(el('strong', '', item.title)); if (item.notes) first.append(el('small', '', item.notes)); addCell(row, item.category || 'Outro'); addCell(row, contactName(item.contactId)); addCell(row, dateLabel(item.dueDate || item.date)); addPill(row, item.type === 'income' ? 'Receita' : 'Despesa', 'category'); addCell(row, currency(item.amount), item.type === 'income' ? 'positive-value' : 'negative-value'); addPill(row, item.status === 'paid' ? (item.type === 'income' ? 'Recebido' : 'Pago') : 'Pendente'); addActions(row, 'transactions', item); body.append(row); });
    field('transactionsEmpty').hidden = list.length > 0;
  }
  function updateSelectFilter(collection, setting, firstOption) {
    const select = document.querySelector(`[data-filter="${collection}"]`); if (!select) return;
    const prior = select.value; const options = setting === 'operationStatuses' ? account().settings[setting] : account().settings[setting];
    select.replaceChildren(new Option(firstOption, ''));
    (collection === 'transactions' ? [] : options).forEach((value) => select.add(new Option(value, value)));
    if ([...select.options].some((option) => option.value === prior)) select.value = prior;
  }
  function renderTasks() {
    const container = field('taskRows'); container.replaceChildren();
    let list = records('tasks').slice().sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
    if (selectedTaskDay) list = list.filter((task) => task.date === selectedTaskDay);
    list.forEach((item) => {
      const row = el('div', 'task-row'); const done = item.status === 'Concluída';
      const check = el('input', 'task-check'); check.type = 'checkbox'; check.checked = done; check.setAttribute('aria-label', `Concluir ${item.title}`); check.dataset.action = 'complete'; check.dataset.id = item.id; row.append(check);
      const main = el('div', 'task-main'); main.append(el('strong', '', item.title)); main.append(el('small', '', `${dateLabel(item.date)}${item.time ? ` · ${item.time}` : ''} · ${item.responsible || 'Sem responsável'}`)); if (item.contactId) main.append(el('small', '', contactName(item.contactId))); row.append(main);
      row.append(el('span', `task-priority ${item.priority === 'Alta' ? 'high' : ''}`, done ? 'Concluída' : item.priority || 'Normal'));
      const edit = el('button', 'row-action', 'Editar'); edit.dataset.action = 'edit'; edit.dataset.collection = 'tasks'; edit.dataset.id = item.id; row.append(edit); container.append(row);
    });
    field('tasksEmpty').hidden = list.length > 0;
    renderCalendar();
  }
  function renderCalendar() {
    const calendar = field('calendarGrid'); if (!calendar) return;
    calendar.replaceChildren();
    const year = shownMonth.getFullYear(), month = shownMonth.getMonth();
    field('calendarMonth').textContent = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(shownMonth);
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((day) => calendar.append(el('span', 'calendar-weekday', day)));
    const start = new Date(year, month, 1).getDay(), total = new Date(year, month + 1, 0).getDate(), previous = new Date(year, month, 0).getDate();
    const taskDates = new Set(records('tasks').filter((task) => task.status !== 'Concluída').map((task) => task.date));
    for (let index = 0; index < 42; index += 1) {
      let day = index - start + 1; let date = new Date(year, month, day); let muted = false;
      if (day < 1) { day = previous + day; date = new Date(year, month - 1, day); muted = true; }
      if (index >= start + total) { day = index - start - total + 1; date = new Date(year, month + 1, day); muted = true; }
      const key = localDate(date); const button = el('button', `calendar-day${key === today() ? ' is-today' : ''}${taskDates.has(key) ? ' has-task' : ''}${muted ? ' is-muted' : ''}`, day); button.type = 'button'; button.dataset.date = key; button.setAttribute('aria-label', `${day} ${new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(date)}`); if (key === selectedTaskDay) button.classList.add('is-today'); calendar.append(button);
    }
  }
  function monthTransactions(monthStart) {
    const key = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}`;
    return records('transactions').filter((item) => (item.date || '').startsWith(key));
  }
  function renderChart(target, months) {
    target.replaceChildren(); const max = Math.max(1, ...months.flatMap((entry) => [entry.income, entry.expense]));
    months.forEach((entry) => { const column = el('div', 'bar-month'); const pair = el('div', 'bar-pair'); const income = el('i'), expense = el('i'); income.style.height = `${Math.max(2, entry.income / max * 100)}%`; expense.style.height = `${Math.max(2, entry.expense / max * 100)}%`; income.title = `Receitas: ${currency(entry.income)}`; expense.title = `Despesas: ${currency(entry.expense)}`; pair.append(income, expense); column.append(pair, el('span', '', entry.label)); target.append(column); });
  }
  function getMonths() {
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + index, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
      const tx = records('transactions').filter((item) => (item.date || '').startsWith(key));
      return { label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(month).replace('.', ''), income: tx.filter((item) => item.type === 'income' && item.status === 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0), expense: tx.filter((item) => item.type === 'expense' && item.status === 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0) };
    });
  }
  function setMetrics() {
    const now = new Date(), monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const tx = records('transactions'), current = tx.filter((item) => (item.date || '').startsWith(monthKey));
    const income = current.filter((item) => item.type === 'income' && item.status === 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expense = current.filter((item) => item.type === 'expense' && item.status === 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const receivable = tx.filter((item) => item.type === 'income' && item.status !== 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const payable = tx.filter((item) => item.type === 'expense' && item.status !== 'paid').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const active = records('operations').filter((item) => ['Em andamento', 'Aguardando'].includes(item.status)).length;
    const pending = records('tasks').filter((item) => item.status !== 'Concluída').length;
    const newContacts = records('contacts').filter((item) => item.createdAt?.startsWith(monthKey)).length;
    const completed = records('tasks').filter((item) => item.status === 'Concluída' && (item.completedAt || item.date || '').startsWith(monthKey)).length;
    const metrics = { income, expense, result: income - expense, receivable, payable, activeOperations: active, pendingTasks: pending, newContacts, completedTasks: completed, financeIncome: income, financeExpense: expense };
    document.querySelectorAll('[data-metric]').forEach((node) => { const value = metrics[node.dataset.metric] || 0; node.textContent = ['income', 'expense', 'result', 'receivable', 'payable', 'financeIncome', 'financeExpense'].includes(node.dataset.metric) ? currency(value) : String(value); });
    renderChart(field('overviewChart'), getMonths()); renderChart(field('reportChart'), getMonths());
  }
  function renderActivity() {
    const container = field('recentActivity'); container.replaceChildren();
    const timeline = [];
    for (const collection of collections) for (const item of records(collection)) timeline.push({ item, collection, date: item.createdAt || item.date || item.dueDate || '' });
    timeline.sort((a, b) => b.date.localeCompare(a.date));
    timeline.slice(0, 5).forEach(({ item, collection, date }) => { const row = el('div', 'activity-row'); row.append(el('span', 'activity-dot', ({ contacts: '♙', catalog: '▦', operations: '◷', tasks: '□', transactions: '↗' })[collection])); const copy = el('span', 'activity-copy'); copy.append(el('strong', '', item.title || item.name)); copy.append(el('small', '', `${titles[collection]} · ${collection === 'transactions' ? currency(item.amount) : collection === 'operations' ? item.status : contactName(item.contactId)}`)); row.append(copy, el('time', 'activity-date', dateLabel(date))); container.append(row); });
    if (!timeline.length) container.append(el('p', 'empty-copy', 'Os registros recentes aparecerão aqui.'));
    const upcoming = field('upcomingTasks'); upcoming.replaceChildren();
    records('tasks').filter((task) => task.status !== 'Concluída' && task.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4).forEach((task) => { const row = el('div', 'upcoming-row'); row.append(el('span', 'activity-dot', '□')); const copy = el('span', 'activity-copy'); copy.append(el('strong', '', task.title), el('small', '', `${dateLabel(task.date)}${task.time ? ` · ${task.time}` : ''}`)); row.append(copy, el('span', 'task-priority', task.priority || 'Normal')); upcoming.append(row); });
    if (!upcoming.childElementCount) upcoming.append(el('p', 'empty-copy', 'Nenhuma tarefa futura pendente.'));
  }
  function renderReports() {
    field('reportPeriod').textContent = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date());
    const container = field('statusReport'); container.replaceChildren();
    const statuses = account().settings.operationStatuses; const all = records('operations');
    statuses.forEach((status) => { const count = all.filter((item) => item.status === status).length; const row = el('div', 'status-report-row'); row.append(el('span', '', status)); const track = el('span', 'status-track'); const fill = el('i'); fill.style.width = `${all.length ? count / all.length * 100 : 0}%`; track.append(fill); row.append(track, el('strong', '', String(count))); container.append(row); });
  }
  function populateSettings() {
    const data = account(); const form = field('companySettingsForm');
    for (const key of ['company', 'industry', 'cnpj', 'phone']) form.elements[key].value = data[key] || '';
    const categories = field('categoriesForm');
    for (const key of ['contactCategories', 'catalogCategories', 'operationTypes', 'operationStatuses', 'financeCategories']) categories.elements[key].value = data.settings[key].join('\n');
    const toggles = field('moduleToggles'); toggles.replaceChildren();
    for (const [key, label] of Object.entries(moduleLabels)) { const row = el('label', 'module-toggle'); const copy = el('span'); copy.append(el('strong', '', label), el('small', '', `Mostrar ${label.toLocaleLowerCase()} na navegação`)); const input = el('input'); input.type = 'checkbox'; input.checked = data.settings.modules[key] !== false; input.dataset.module = key; row.append(copy, input); toggles.append(row); }
  }
  function refresh() {
    renderContacts(); renderCatalog(); renderOperations(); renderTasks(); renderTransactions(); setMetrics(); renderActivity(); renderReports(); applyModules();
  }
  function applyModules() {
    const settings = account().settings.modules;
    document.querySelectorAll('.main-nav [data-page]').forEach((link) => { const key = link.dataset.page; const module = key === 'finance' ? 'finance' : key === 'reports' ? 'reports' : key; link.hidden = settings[module] === false; });
    document.querySelectorAll('.page').forEach((page) => { const key = page.id; page.hidden = ['contacts', 'catalog', 'operations', 'tasks', 'finance', 'reports'].includes(key) && settings[key === 'finance' ? 'finance' : key] === false; });
  }

  const formSpecs = {
    contacts: { title: 'Contato', fields: [
      ['name', 'Nome ou razão social', 'text', true], ['category', 'Categoria', 'select', true, 'contactCategories'], ['email', 'E-mail', 'email'], ['phone', 'Telefone', 'tel'], ['document', 'CPF/CNPJ', 'text'], ['address', 'Endereço', 'text'], ['notes', 'Observações', 'textarea'],
    ] },
    catalog: { title: 'Item do catálogo', fields: [
      ['name', 'Nome do item', 'text', true], ['category', 'Categoria', 'select', true, 'catalogCategories'], ['code', 'Código ou referência', 'text'], ['unit', 'Unidade', 'text'], ['price', 'Preço ou custo', 'number', false, '', '0.01'], ['description', 'Descrição', 'textarea'],
    ] },
    operations: { title: 'Operação', fields: [
      ['title', 'Título ou identificação', 'text', true], ['type', 'Tipo', 'select', true, 'operationTypes'], ['contactId', 'Contato relacionado', 'contact-select'], ['responsible', 'Responsável', 'text'], ['createdDate', 'Data de criação', 'date'], ['dueDate', 'Prazo', 'date'], ['status', 'Status', 'select', true, 'operationStatuses'], ['value', 'Valor (opcional)', 'number', false, '', '0.01'], ['description', 'Descrição e observações', 'textarea'],
    ] },
    tasks: { title: 'Tarefa', fields: [
      ['title', 'Título da atividade', 'text', true], ['date', 'Data', 'date', true], ['time', 'Horário', 'time'], ['responsible', 'Responsável', 'text'], ['priority', 'Prioridade', 'select', true, ['Baixa', 'Normal', 'Alta']], ['status', 'Status', 'select', true, ['Pendente', 'Em andamento', 'Concluída']], ['contactId', 'Contato relacionado', 'contact-select'], ['operationId', 'Operação relacionada', 'operation-select'], ['description', 'Observações', 'textarea'],
    ] },
    transactions: { title: 'Lançamento financeiro', fields: [
      ['title', 'Descrição', 'text', true], ['type', 'Tipo de lançamento', 'select', true, ['income|Receita', 'expense|Despesa']], ['category', 'Categoria', 'select', true, 'financeCategories'], ['amount', 'Valor', 'number', true, '', '0.01'], ['date', 'Data do lançamento', 'date', true], ['dueDate', 'Vencimento', 'date'], ['status', 'Situação', 'select', true, ['pending|Pendente', 'paid|Pago ou recebido']], ['contactId', 'Contato relacionado', 'contact-select'], ['operationId', 'Operação relacionada', 'operation-select'], ['notes', 'Observações', 'textarea'],
    ] },
  };
  function optionsFor(spec) {
    if (Array.isArray(spec)) return spec.map((option) => { const [value, label] = option.split('|'); return [value, label || value]; });
    const values = account().settings[spec] || [];
    if (spec === 'operationStatuses' && !values.includes('A iniciar')) return ['A iniciar', ...values].map((x) => [x, x]);
    return values.map((value) => [value, value]);
  }
  function makeField(spec, value) {
    const [name, label, type, required = false, source = '', step = ''] = spec;
    const wrapper = el('label'); wrapper.append(el('span', '', label)); let input;
    if (type === 'select' || type.endsWith('-select')) {
      input = el('select'); input.name = name;
      input.add(new Option('Selecione', ''));
      let opts = type === 'contact-select' ? records('contacts').map((item) => [item.id, item.name]) : type === 'operation-select' ? records('operations').map((item) => [item.id, item.title]) : optionsFor(source);
      opts.forEach(([v, title]) => input.add(new Option(title, v)));
      if (value && ![...input.options].some((option) => option.value === value)) input.add(new Option(value, value));
    } else if (type === 'textarea') { input = el('textarea'); input.name = name; input.rows = 3; }
    else { input = el('input'); input.name = name; input.type = type; if (type === 'number') { input.min = '0'; input.step = step || '0.01'; } if (type === 'text' || type === 'email' || type === 'tel') input.maxLength = 180; }
    input.required = required; input.value = value ?? '';
    if (type === 'number' && value !== undefined && value !== '') input.value = String(value);
    wrapper.append(input); return wrapper;
  }
  function openForm(collection, item = null) {
    activeCollection = collection; editId = item?.id || null;
    const spec = formSpecs[collection]; const form = field('recordForm'); form.replaceChildren();
    field('modalKicker').textContent = editId ? 'EDITAR REGISTRO' : 'NOVO REGISTRO';
    field('modalTitle').textContent = `${editId ? 'Editar' : 'Novo'} ${spec.title.toLocaleLowerCase()}`;
    field('modalDescription').textContent = `As informações serão salvas na conta ${store.isDemo() ? 'de demonstração' : 'da empresa'}.`;
    for (const entry of spec.fields) {
      const [name] = entry; let value = item?.[name];
      if (collection === 'operations' && name === 'createdDate' && !value) value = dateValue(item?.createdDate || item?.createdAt) || today();
      if (collection === 'tasks' && name === 'date' && !value) value = today();
      if (collection === 'transactions' && name === 'date' && !value) value = today();
      if (name === 'status' && !value) value = collection === 'operations' ? 'A iniciar' : collection === 'tasks' ? 'Pendente' : collection === 'transactions' ? 'pending' : '';
      if (name === 'priority' && !value) value = 'Normal';
      form.append(makeField(entry, value));
    }
    const error = el('div', 'form-error'); error.id = 'recordError'; error.setAttribute('role', 'alert'); form.append(error);
    const actions = el('div', 'record-form-actions'); const cancel = el('button', 'button button-secondary', 'Cancelar'); cancel.type = 'button'; cancel.dataset.close = ''; const submit = el('button', 'button button-primary', editId ? 'Salvar alterações' : `Criar ${titles[collection]}`); submit.type = 'submit'; actions.append(cancel, submit); form.append(actions);
    lastFocusedElement = document.activeElement;
    field('recordModal').classList.add('is-open'); field('recordModal').setAttribute('aria-hidden', 'false');
    form.querySelector('input,select,textarea')?.focus();
  }
  function closeForm() { const wasOpen = field('recordModal').classList.contains('is-open'); field('recordModal').classList.remove('is-open'); field('recordModal').setAttribute('aria-hidden', 'true'); activeCollection = null; editId = null; if (wasOpen && lastFocusedElement?.isConnected) lastFocusedElement.focus(); }
  function normalizeRecord(collection, data, existing) {
    const record = { ...(existing || {}), ...data, id: existing?.id || id(), createdAt: existing?.createdAt || new Date().toISOString() };
    if (collection === 'contacts' && !record.category) record.category = 'Outro';
    if (collection === 'catalog') record.price = Number(record.price) || 0;
    if (collection === 'operations') { record.value = Number(record.value) || 0; record.status ||= 'A iniciar'; }
    if (collection === 'transactions') { record.amount = Number(record.amount) || 0; record.status ||= 'pending'; }
    if (collection === 'tasks') record.status ||= 'Pendente';
    return record;
  }
  function submitRecord(event) {
    event.preventDefault();
    const form = event.currentTarget; if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    for (const key of ['contactId', 'operationId']) if (!data[key]) data[key] = '';
    if (activeCollection === 'contacts' && !data.name.trim()) return;
    if (['transactions', 'catalog', 'operations'].includes(activeCollection)) { const key = activeCollection === 'transactions' ? 'amount' : 'value'; if (data[key] && Number(data[key]) < 0) { field('recordError').textContent = 'Informe um valor igual ou maior que zero.'; return; } }
    const list = records(activeCollection), existing = list.find((item) => item.id === editId);
    const saved = normalizeRecord(activeCollection, data, existing);
    const wasEditing = Boolean(editId), collection = activeCollection;
    save(collection, wasEditing ? list.map((item) => item.id === editId ? saved : item) : [...list, saved]);
    closeForm(); refresh(); toast(`${specLabel(collection)} ${wasEditing ? 'atualizado' : 'adicionado'} com sucesso.`);
  }
  function specLabel(collection) { return titles[collection] || 'Registro'; }
  function deleteRecord(collection, recordId) {
    const target = records(collection).find((item) => item.id === recordId); if (!target) return;
    const name = target.name || target.title;
    if (!window.confirm(`Excluir “${name}”? Esta ação não pode ser desfeita.`)) return;
    save(collection, records(collection).filter((item) => item.id !== recordId)); refresh(); toast(`${specLabel(collection)} excluído.`);
  }
  function handleRowAction(event) {
    const button = event.target.closest('[data-action]'); if (!button) return;
    const recordId = button.dataset.id;
    if (button.dataset.action === 'edit') { const collection = button.dataset.collection; const item = records(collection).find((entry) => entry.id === recordId); if (item) openForm(collection, item); }
    if (button.dataset.action === 'delete') deleteRecord(button.dataset.collection, recordId);
    if (button.dataset.action === 'complete') { const list = records('tasks'); save('tasks', list.map((item) => item.id === recordId ? { ...item, status: button.checked ? 'Concluída' : 'Pendente', completedAt: button.checked ? today() : '' } : item)); refresh(); }
  }
  function submitCompanySettings(event) {
    event.preventDefault(); const form = event.currentTarget; const data = account();
    for (const key of ['company', 'industry', 'cnpj', 'phone']) data[key] = form.elements[key].value.trim();
    store.saveActiveProfile({ company: data.company, industry: data.industry, cnpj: data.cnpj, phone: data.phone });
    hydrateIdentity(); toast('Informações da empresa atualizadas.');
  }
  function submitCategories(event) {
    event.preventDefault(); const form = event.currentTarget; const data = account();
    for (const key of ['contactCategories', 'catalogCategories', 'operationTypes', 'operationStatuses', 'financeCategories']) {
      const values = form.elements[key].value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
      if (values.length) data.settings[key] = [...new Set(values)];
    }
    store.saveSettings(data.settings); populateSettings(); refresh(); toast('Categorias e fluxos salvos.');
  }
  function hydrateIdentity() {
    const user = account(); const company = user?.company || 'Sua empresa';
    field('companyName').textContent = company; field('companyAvatar').textContent = initials(company) || 'EM'; field('companyMeta').textContent = user?.industry || user?.email || 'Espaço de trabalho';
    field('userName').textContent = (user?.name || company).trim().split(/\s+/)[0]; field('userAvatar').textContent = initials(user?.name || company);
    document.querySelectorAll('[data-brand]').forEach((node) => { node.textContent = window.APP_CONFIG.brand; });
    field('demoChip').hidden = !store.isDemo();
    field('todayLabel').textContent = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  }

  document.addEventListener('click', (event) => {
    const nav = event.target.closest('[data-page]'); if (nav) { event.preventDefault(); showPage(nav.dataset.page); }
    const create = event.target.closest('[data-new]'); if (create) openForm(create.dataset.new);
    if (event.target.closest('[data-close]')) closeForm();
    if (event.target === field('recordModal')) closeForm();
    const day = event.target.closest('[data-date]'); if (day) { selectedTaskDay = selectedTaskDay === day.dataset.date ? '' : day.dataset.date; renderTasks(); }
  });
  document.addEventListener('input', (event) => { if (event.target.matches('[data-search]')) refresh(); });
  document.addEventListener('change', (event) => { if (event.target.matches('[data-filter]')) refresh(); if (event.target.matches('[data-action="complete"]')) handleRowAction(event); });
  document.addEventListener('click', handleRowAction);
  field('recordForm').addEventListener('submit', submitRecord);
  field('companySettingsForm').addEventListener('submit', submitCompanySettings);
  field('categoriesForm').addEventListener('submit', submitCategories);
  field('moduleToggles').addEventListener('change', (event) => { if (!event.target.matches('[data-module]')) return; const settings = account().settings; settings.modules[event.target.dataset.module] = event.target.checked; store.saveSettings(settings); applyModules(); if (!event.target.checked && currentPage === event.target.dataset.module) showPage('dashboard'); });
  field('menuToggle').addEventListener('click', () => field('sidebar').classList.toggle('is-open'));
  field('logoutButton').addEventListener('click', () => { store.logout(); window.location.replace('index.html'); });
  field('previousMonth').addEventListener('click', () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1); renderCalendar(); });
  field('nextMonth').addEventListener('click', () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1); renderCalendar(); });
  field('todayButton').addEventListener('click', () => { shownMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); selectedTaskDay = today(); showPage('tasks'); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeForm(); field('sidebar').classList.remove('is-open'); }
    if (event.key === 'Tab' && field('recordModal').classList.contains('is-open')) {
      const focusable = [...field('recordModal').querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  hydrateIdentity(); populateSettings(); refresh();
  const initial = location.hash.slice(1); if (pageNames[initial] && initial !== 'dashboard') showPage(initial);
})();
