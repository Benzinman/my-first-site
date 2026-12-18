/* =========================================================
   Хранилище: localStorage + fallback в sessionStorage
   ========================================================= */
function lsGet(key) {
    try {
        const v = localStorage.getItem(key);
        if (v !== null) return v;
    } catch (e) {}
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
}
function lsSet(key, value) {
    let saved = false;
    try { localStorage.setItem(key, value); saved = true; } catch (e) {}
    if (!saved) { try { sessionStorage.setItem(key, value); } catch (e) {} }
}
function lsRemove(key) {
    try { localStorage.removeItem(key); } catch (e) {}
    try { sessionStorage.removeItem(key); } catch (e) {}
}

/* =========================================================
   1. Переключатель темы
   ========================================================= */
const themeToggle = document.getElementById('themeToggle');
themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    lsSet('theme', next);
});

/* =========================================================
   2. Приветствие с сохранённым именем
   ========================================================= */
const NAME_KEY      = 'contactName';
const greeting      = document.getElementById('greeting');
const greetingText  = document.getElementById('greetingText');
const greetingClear = document.getElementById('greetingClear');

function showGreeting(name) {
    greetingText.textContent = '👋 Привет, ' + name + '!';
    greeting.hidden = false;
    greeting.classList.remove('show');
    void greeting.offsetWidth;
    greeting.classList.add('show');
}
function hideGreeting() {
    greeting.classList.remove('show');
    greeting.hidden = true;
}
function updateGreeting() {
    const saved = (lsGet(NAME_KEY) || '').trim();
    if (saved) showGreeting(saved);
    else hideGreeting();
}

/* =========================================================
   3. Модальное окно
   ========================================================= */
const overlay    = document.getElementById('modalOverlay');
const modal      = overlay.querySelector('.modal');
const openBtn    = document.getElementById('contactBtn');
const closeBtn   = document.getElementById('modalClose');
const form       = document.getElementById('contactForm');
const nameInput  = document.getElementById('name');
const emailInput = document.getElementById('email');
const msgInput   = document.getElementById('message');
const thanksEl   = document.getElementById('thanks');
const nameHint   = document.getElementById('nameHint');

let lastFocused = null;

function prefillName() {
    if (nameInput.value.trim()) return;
    const saved = (lsGet(NAME_KEY) || '').trim();
    if (!saved) return;
    nameInput.value = saved;
    nameHint.textContent = 'Мы вас помним — имя подставлено автоматически. Можно изменить.';
    nameHint.hidden = false;
    nameHint.classList.add('show');
}

function openModal() {
    lastFocused = document.activeElement;
    [nameInput, emailInput, msgInput].forEach(clearError);
    prefillName();
    overlay.classList.add('open');
    document.body.classList.add('no-scroll');
    setTimeout(() => {
        if (nameInput.value.trim()) msgInput.focus();
        else nameInput.focus();
    }, 120);
}

function closeModal() {
    overlay.classList.remove('open');
    document.body.classList.remove('no-scroll');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

openBtn.addEventListener('click', openModal);
closeBtn.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
});
overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !overlay.classList.contains('open')) return;
    const focusables = modal.querySelectorAll(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last  = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
    }
});

/* =========================================================
   4. Валидация формы связи
   ========================================================= */
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setError(input, message) {
    const field = input.closest('.field');
    const errorEl = field.querySelector('.field-error');
    field.classList.add('has-error');
    errorEl.textContent = message;
    input.setAttribute('aria-invalid', 'true');
}
function clearError(input) {
    const field = input.closest('.field');
    const errorEl = field.querySelector('.field-error');
    field.classList.remove('has-error');
    errorEl.textContent = '';
    input.removeAttribute('aria-invalid');
}
function validateName() {
    const v = nameInput.value.trim();
    if (!v) { setError(nameInput, 'Пожалуйста, введите имя'); return false; }
    clearError(nameInput); return true;
}
function validateEmail() {
    const v = emailInput.value.trim();
    if (!v) { setError(emailInput, 'Пожалуйста, введите email'); return false; }
    if (!emailRe.test(v)) { setError(emailInput, 'Похоже, email некорректный — проверьте, пожалуйста'); return false; }
    clearError(emailInput); return true;
}
function validateMessage() {
    const v = msgInput.value.trim();
    if (!v) { setError(msgInput, 'Напишите пару слов — это важно'); return false; }
    clearError(msgInput); return true;
}

nameInput.addEventListener('input', () => { if (nameInput.value.trim()) clearError(nameInput); });
emailInput.addEventListener('input', () => { if (emailRe.test(emailInput.value.trim())) clearError(emailInput); });
msgInput.addEventListener('input', () => { if (msgInput.value.trim()) clearError(msgInput); });

nameInput.addEventListener('blur', validateName);
emailInput.addEventListener('blur', validateEmail);
msgInput.addEventListener('blur', validateMessage);

/* =========================================================
   5. Отправка формы связи
   ========================================================= */
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const okName    = validateName();
    const okEmail   = validateEmail();
    const okMessage = validateMessage();

    if (!okName || !okEmail || !okMessage) {
        if (!okName)        nameInput.focus();
        else if (!okEmail)  emailInput.focus();
        else                msgInput.focus();
        return;
    }

    const name = nameInput.value.trim();
    lsSet(NAME_KEY, name);

    thanksEl.textContent =
        'Спасибо, ' + name + '! Я получил ваше сообщение и свяжусь с вами.';
    thanksEl.hidden = false;
    thanksEl.classList.remove('show');
    void thanksEl.offsetWidth;
    thanksEl.classList.add('show');

    updateGreeting();

    emailInput.value = '';
    msgInput.value = '';
    [nameInput, emailInput, msgInput].forEach(clearError);

    closeModal();
    thanksEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

/* =========================================================
   6. Кнопка «Забыть имя»
   ========================================================= */
greetingClear.addEventListener('click', () => {
    lsRemove(NAME_KEY);
    hideGreeting();
    nameInput.value = '';
    nameHint.hidden = true;
    nameHint.classList.remove('show');
});

/* =========================================================
   7. Кнопка «Мне повезёт»
   ========================================================= */
const randomQueries = [
    "как стать vibe-разработчиком",
    "лучшие практики промпт-инжиниринга",
    "красивые CSS-анимации примеры",
    "что такое glassmorphism в дизайне",
    "генеративный ИИ для веб-разработки",
    "тренды веб-дизайна 2025",
    "как нейросети пишут код",
    "минимализм в UI дизайне",
    "CSS backdrop-filter эффекты",
    "советы начинающему фронтенд-разработчику",
    "что почитать про промпт-инжиниринг",
    "вдохновляющие одностраничные сайты"
];

document.getElementById("luckyBtn").addEventListener("click", () => {
    const query = randomQueries[Math.floor(Math.random() * randomQueries.length)];
    const url = "https://www.google.com/search?q=" + encodeURIComponent(query);
    window.open(url, "_blank", "noopener,noreferrer");
});

/* =========================================================
   8. Мои заявки — таблица с поиском, фильтром, счётчиками
   ========================================================= */
const TASKS_KEY = 'tasks';
const STATUSES  = ['новая', 'в работе', 'выполнена'];

/**
 * Заявка — объект:
 * {
 *   id:        number (уникальный номер, начиная с 1),
 *   title:     "описание заявки",
 *   status:    "новая" | "в работе" | "выполнена",
 *   createdAt: "2026-12-16" (формат ГГГГ-ММ-ДД)
 * }
 */
let tasks = [];
let filterStatus = 'all';
let searchQuery  = '';
let reportPeriod = 'all';  // 'today' | 'week' | 'month' | 'all'

/* --- DOM-ссылки --- */
const taskForm            = document.getElementById('taskForm');
const taskInput           = document.getElementById('taskInput');
const taskStatus          = document.getElementById('taskStatus');
const taskError           = document.getElementById('taskError');
const taskSearch          = document.getElementById('taskSearch');
const taskFilterSelect    = document.getElementById('taskFilterSelect');
const csvExportBtn        = document.getElementById('csvExportBtn');
const csvImportBtn        = document.getElementById('csvImportBtn');
const csvInput            = document.getElementById('csvInput');
const importMessage       = document.getElementById('importMessage');
const taskTableBody       = document.getElementById('taskTableBody');
const taskTableWrapper    = document.getElementById('taskTableWrapper');
const taskEmpty           = document.getElementById('taskEmpty');
const counterNewEl        = document.getElementById('counterNew');
const counterInProgressEl = document.getElementById('counterInProgress');
const counterDoneEl       = document.getElementById('counterDone');

/* Отчёт по заявкам */
const reportPeriodSelect = document.getElementById('reportPeriod');
const reportTotalEl      = document.getElementById('reportTotal');
const reportDoneEl       = document.getElementById('reportDone');
const reportProgressEl   = document.getElementById('reportProgress');
const reportNewEl        = document.getElementById('reportNew');
const reportPercentEl    = document.getElementById('reportPercent');

/* --- Утилиты --- */
function makeDate() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
}

function parseIsoDate(iso) {
    if (typeof iso !== 'string') return new Date();
    const parts = iso.split('-');
    if (parts.length !== 3) return new Date();
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
}

function formatCreatedAt(iso) {
    const date = parseIsoDate(iso);
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).replace(/\s*г\.\s*$/, '');
}

function normalizeStatus(s) {
    return STATUSES.includes(s) ? s : 'новая';
}
function statusKey(status) {
    if (status === 'в работе')  return 'progress';
    if (status === 'выполнена') return 'done';
    return 'new';
}
function statusLabel(status) {
    if (status === 'в работе')  return 'В работе';
    if (status === 'выполнена') return 'Выполнена';
    return 'Новая';
}

/* --- Загрузка с миграцией старых данных --- */
function loadTasks() {
    try {
        const raw = lsGet(TASKS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        const result = [];
        const seenIds = new Set();
        let maxId = 0;

        parsed.forEach(t => {
            if (!t || typeof t !== 'object') return;

            let record = null;

            if (typeof t.title === 'string' && STATUSES.includes(t.status)) {
                record = {
                    id: Number(t.id) || 0,
                    title: t.title,
                    status: t.status,
                    createdAt: (typeof t.createdAt === 'string' && t.createdAt) ? t.createdAt : makeDate()
                };
            }
            else if (typeof t.text === 'string') {
                record = {
                    id: Number(t.id) || 0,
                    title: t.text,
                    status: t.done ? 'выполнена' : 'новая',
                    createdAt: (typeof t.createdAt === 'string' && t.createdAt) ? t.createdAt : makeDate()
                };
            }

            if (!record) return;

            if (!Number.isInteger(record.id) || record.id <= 0 || seenIds.has(record.id)) {
                record.id = 0;
            } else {
                seenIds.add(record.id);
                if (record.id > maxId) maxId = record.id;
            }

            result.push(record);
        });

        result.forEach(t => {
            if (t.id === 0) {
                maxId += 1;
                t.id = maxId;
            }
        });

        return result;
    } catch (e) {
        return [];
    }
}

function saveTasks() {
    try { lsSet(TASKS_KEY, JSON.stringify(tasks)); } catch (e) {}
}

function makeNextId() {
    if (!tasks.length) return 1;
    return Math.max(...tasks.map(t => Number(t.id) || 0)) + 1;
}

/* --- Фильтр + поиск --- */
function getVisibleTasks() {
    let list = tasks;

    if (filterStatus !== 'all') {
        list = list.filter(t => t.status === filterStatus);
    }

    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        list = list.filter(t => t.title.toLowerCase().includes(q));
    }

    return list.slice();
}

/* --- Счётчики --- */
function updateCounters() {
    const newCount      = tasks.filter(t => t.status === 'новая').length;
    const progressCount = tasks.filter(t => t.status === 'в работе').length;
    const doneCount     = tasks.filter(t => t.status === 'выполнена').length;

    counterNewEl.textContent        = newCount;
    counterInProgressEl.textContent = progressCount;
    counterDoneEl.textContent       = doneCount;

    // Отчёт тоже должен обновляться при любом изменении списка заявок
    updateReport();
}

/* --- Пустое состояние --- */
function updateEmptyState() {
    if (taskTableBody.children.length === 0) {
        taskTableWrapper.hidden = true;
        taskEmpty.hidden = false;

        if (tasks.length === 0) {
            taskEmpty.textContent = 'Пока нет заявок — добавьте первую ✨';
        } else if (searchQuery && filterStatus !== 'all') {
            taskEmpty.textContent = 'Ничего не найдено по запросу «' + searchQuery + '» и фильтру';
        } else if (searchQuery) {
            taskEmpty.textContent = 'Ничего не найдено по запросу «' + searchQuery + '»';
        } else {
            taskEmpty.textContent = 'Заявок с таким статусом нет';
        }
    } else {
        taskTableWrapper.hidden = false;
        taskEmpty.hidden = true;
    }
}

/* --- Ошибка валидации поля формы --- */
function showTaskError(message) {
    taskError.textContent = message;
    taskError.classList.add('show');
    taskInput.classList.add('has-error');
    taskInput.setAttribute('aria-invalid', 'true');
}
function clearTaskError() {
    taskError.textContent = '';
    taskError.classList.remove('show');
    taskInput.classList.remove('has-error');
    taskInput.removeAttribute('aria-invalid');
}
function hasDuplicate(title) {
    const lower = title.toLowerCase();
    return tasks.some(t => t.title.toLowerCase() === lower);
}

taskInput.addEventListener('invalid', (e) => {
    e.preventDefault();
    if (taskInput.validity.tooShort) {
        showTaskError('Описание должно содержать минимум 3 символа');
    } else {
        showTaskError('Введите описание заявки');
    }
});
taskInput.addEventListener('input', () => {
    if (taskInput.value.trim()) clearTaskError();
});

/* --- Создание строки таблицы через document.createElement --- */
function createTaskRow(task) {
    const tr = document.createElement('tr');
    tr.className = 'task-row';
    tr.dataset.id = String(task.id);

    // Ячейка 1: №
    const tdNum = document.createElement('td');
    tdNum.className = 'task-cell task-cell-num';
    tdNum.textContent = task.id;

    // Ячейка 2: Описание
    const tdTitle = document.createElement('td');
    tdTitle.className = 'task-cell task-cell-title';
    tdTitle.textContent = task.title;

    // Ячейка 3: Статус (select)
    const tdStatus = document.createElement('td');
    tdStatus.className = 'task-cell task-cell-status status-' + statusKey(task.status);

    const statusSelect = document.createElement('select');
    statusSelect.className = 'row-status-select status-' + statusKey(task.status);
    statusSelect.setAttribute('aria-label', 'Изменить статус заявки');
    STATUSES.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = statusLabel(s);
        if (s === task.status) opt.selected = true;
        statusSelect.appendChild(opt);
    });
    statusSelect.addEventListener('change', () => {
        task.status = normalizeStatus(statusSelect.value);
        const newKey = statusKey(task.status);
        statusSelect.className = 'row-status-select status-' + newKey;
        tdStatus.className = 'task-cell task-cell-status status-' + newKey;
        saveTasks();
        updateCounters();  // ← здесь вызывается и updateReport()

        if (filterStatus !== 'all' && task.status !== filterStatus) {
            tr.remove();
            updateEmptyState();
        }
    });
    tdStatus.appendChild(statusSelect);

    // Ячейка 4: Дата создания
    const tdDate = document.createElement('td');
    tdDate.className = 'task-cell task-cell-date';
    tdDate.textContent = formatCreatedAt(task.createdAt);

    // Ячейка 5: Действия
    const tdActions = document.createElement('td');
    tdActions.className = 'task-cell task-cell-actions';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-delete';
    delBtn.textContent = 'Удалить';
    delBtn.setAttribute('aria-label', 'Удалить заявку');
    delBtn.addEventListener('click', () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        tr.remove();
        updateCounters();  // ← здесь вызывается и updateReport()
        updateEmptyState();
    });
    tdActions.appendChild(delBtn);

    tr.appendChild(tdNum);
    tr.appendChild(tdTitle);
    tr.appendChild(tdStatus);
    tr.appendChild(tdDate);
    tr.appendChild(tdActions);

    return tr;
}

/* --- Полная отрисовка таблицы --- */
function renderList() {
    taskTableBody.innerHTML = '';
    const visible = getVisibleTasks();
    visible.forEach(task => {
        taskTableBody.appendChild(createTaskRow(task));
    });
    updateCounters();  // ← здесь вызывается и updateReport()
    updateEmptyState();
}

/* --- Добавление новой заявки --- */
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = taskInput.value.trim();

    if (!title) {
        showTaskError('Введите описание заявки');
        taskInput.focus();
        return;
    }
    if (title.length < 3) {
        showTaskError('Описание должно содержать минимум 3 символа');
        taskInput.focus();
        return;
    }
    if (hasDuplicate(title)) {
        showTaskError('Такая заявка уже есть');
        taskInput.focus();
        return;
    }

    clearTaskError();

    const task = {
        id: makeNextId(),
        title: title,
        status: normalizeStatus(taskStatus.value),
        createdAt: makeDate()
    };

    tasks.push(task);
    saveTasks();

    if (filterStatus !== 'all' && task.status !== filterStatus) {
        filterStatus = 'all';
        taskFilterSelect.value = 'all';
    }

    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        searchQuery = '';
        taskSearch.value = '';
    }

    renderList();  // ← перерисовка + updateCounters() + updateReport()

    taskInput.value = '';
    taskStatus.value = 'новая';
    taskInput.focus();
});

/* --- Фильтр --- */
taskFilterSelect.addEventListener('change', () => {
    const v = taskFilterSelect.value;
    filterStatus = (v === 'all' || STATUSES.includes(v)) ? v : 'all';
    renderList();
});

/* --- Поиск --- */
taskSearch.addEventListener('input', () => {
    searchQuery = taskSearch.value.trim();
    renderList();
});

/* =========================================================
   9. Выгрузка в CSV
   ========================================================= */

/**
 * Экранирует значение по стандарту CSV (RFC 4180):
 * — если есть запятая, кавычка, перевод строки или ведущие/замыкающие пробелы,
 *   оборачивает значение в двойные кавычки;
 * — каждая внутренняя кавычка удваивается.
 */
function csvEscape(value) {
    const str = String(value ?? '');
    const needsQuotes = /[",\r\n]/.test(str) || /^\s|\s$/.test(str);
    if (!needsQuotes) return str;
    return '"' + str.replace(/"/g, '""') + '"';
}

/**
 * Собирает CSV-строку из всех заявок в хранилище (не только отфильтрованных).
 */
function buildCsvText() {
    const header = ['№', 'Описание', 'Статус', 'Дата создания'];
    const lines = [header.map(csvEscape).join(',')];

    // Собираем заявки НАПРЯМУЮ из localStorage
    let stored = [];
    try {
        const raw = lsGet(TASKS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) stored = parsed;
        }
    } catch (e) {
        stored = [];
    }

    if (!stored.length) stored = tasks;

    stored.forEach(t => {
        if (!t || typeof t !== 'object') return;
        const title  = typeof t.title === 'string' ? t.title
                     : (typeof t.text === 'string' ? t.text : '');
        const status = STATUSES.includes(t.status) ? t.status
                     : (t.done ? 'выполнена' : 'новая');
        const date   = (typeof t.createdAt === 'string' && t.createdAt)
                     ? t.createdAt
                     : '';

        const row = [t.id ?? '', title, status, date];
        lines.push(row.map(csvEscape).join(','));
    });

    return { csv: lines.join('\r\n'), count: lines.length - 1 };
}

/**
 * Инициирует скачивание файла «заявки.csv».
 * Использует Blob + URL.createObjectURL + <a download>.
 */
function downloadCsv() {
    const { csv, count } = buildCsvText();

    // BOM (UTF-8) — чтобы Excel корректно открыл кириллицу
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'заявки.csv';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        URL.revokeObjectURL(url);
        link.remove();
    }, 0);

    if (count > 0) {
        const original = csvExportBtn.textContent;
        csvExportBtn.textContent = '✅ Скачано (' + count + ')';
        setTimeout(() => {
            csvExportBtn.textContent = original;
        }, 1600);
    }
}

csvExportBtn.addEventListener('click', downloadCsv);

/* =========================================================
   10. Загрузка из CSV
   ========================================================= */

/**
 * Разбирает CSV-текст в массив массивов строк.
 *
 * Корректно обрабатывает:
 *  — значения в двойных кавычках (запятые и переносы строк внутри кавычек
 *    не считаются разделителями);
 *  — удвоенные кавычки внутри значений («""» → «"»);
 *  — переводы строк CRLF / LF / CR;
 *  — BOM в начале файла.
 */
function parseCsv(text) {
    if (typeof text !== 'string') text = '';

    // Убираем BOM (UTF-8 Byte Order Mark), если он есть в начале файла
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let i = 0;

    while (i < text.length) {
        const ch = text[i];

        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i += 2;
                } else {
                    inQuotes = false;
                    i++;
                }
            } else {
                field += ch;
                i++;
            }
        } else {
            if (ch === '"') {
                inQuotes = true;
                i++;
            } else if (ch === ',') {
                row.push(field);
                field = '';
                i++;
            } else if (ch === '\r' || ch === '\n') {
                row.push(field);
                rows.push(row);
                row = [];
                field = '';
                if (ch === '\r' && text[i + 1] === '\n') i += 2;
                else i++;
            } else {
                field += ch;
                i++;
            }
        }
    }

    if (field !== '' || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}

/**
 * Показывает сообщение о результате импорта CSV.
 * Само скрывается через 4 секунды.
 */
function showImportMessage(message, isSuccess = false) {
    importMessage.textContent = message;
    importMessage.hidden = false;
    importMessage.classList.toggle('success', !!isSuccess);

    clearTimeout(showImportMessage._timer);
    showImportMessage._timer = setTimeout(() => {
        importMessage.hidden = true;
        importMessage.classList.remove('success');
    }, 4000);
}

/* Клик по кнопке «Загрузить из CSV» программно открывает файловый диалог */
csvImportBtn.addEventListener('click', () => {
    csvInput.click();
});

/* Обработка выбора файла */
csvInput.addEventListener('change', () => {
    const file = csvInput.files && csvInput.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (e) => {
        try {
            const text = (e && e.target && typeof e.target.result === 'string')
                ? e.target.result
                : '';
            const rows = parseCsv(text);

            const dataRows = rows.filter((r, idx) =>
                idx > 0 && r.some(cell => String(cell).trim() !== '')
            );

            if (dataRows.length === 0) {
                showImportMessage('Файл пустой или содержит только заголовок', false);
                return;
            }

            let imported = 0;
            let skipped  = 0;

            dataRows.forEach(cols => {
                const titleRaw  = String(cols[1] ?? '').trim();
                const statusRaw = String(cols[2] ?? '').trim().toLowerCase();
                const dateRaw   = String(cols[3] ?? '').trim();

                if (!titleRaw) {
                    skipped++;
                    return;
                }

                let status = 'новая';
                if (statusRaw === 'в работе')       status = 'в работе';
                else if (statusRaw === 'выполнена') status = 'выполнена';

                let createdAt = makeDate();
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) {
                    createdAt = dateRaw;
                }

                tasks.push({
                    id: makeNextId(),
                    title: titleRaw,
                    status: status,
                    createdAt: createdAt
                });
                imported++;
            });

            if (imported === 0) {
                showImportMessage('Не удалось импортировать заявки — проверьте формат файла', false);
                return;
            }

            saveTasks();
            renderList();  // ← перерисует таблицу, обновит счётчики и отчёт

            let msg = 'Импортировано заявок: ' + imported;
            if (skipped > 0) msg += ' (пропущено: ' + skipped + ')';
            showImportMessage(msg, true);
        } catch (err) {
            showImportMessage('Ошибка при чтении файла: ' + (err && err.message ? err.message : 'неизвестная'), false);
        } finally {
            csvInput.value = '';
        }
    };

    reader.onerror = () => {
        showImportMessage('Не удалось прочитать файл', false);
        csvInput.value = '';
    };

    reader.readAsText(file);
});

/* =========================================================
   11. Отчёт по заявкам
   ========================================================= */

/**
 * Возвращает строку «YYYY-MM-DD» начала выбранного периода,
 * либо null, если период — «За всё время» (без фильтрации).
 *
 * Логика:
 *  — «За сегодня» — сегодняшняя дата;
 *  — «За неделю»  — сегодня − 7 дней;
 *  — «За месяц»   — сегодня − 30 дней;
 *  — «За всё время» — без фильтра.
 */
function getPeriodStartIso() {
    if (reportPeriod === 'all') return null;

    // Локальная полночь сегодняшнего дня
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let daysBack = 0;
    if (reportPeriod === 'week')  daysBack = 7;
    else if (reportPeriod === 'month') daysBack = 30;

    // Клонируем сегодня и вычитаем нужное количество дней
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    start.setDate(start.getDate() - daysBack);

    const yyyy = start.getFullYear();
    const mm   = String(start.getMonth() + 1).padStart(2, '0');
    const dd   = String(start.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
}

/**
 * Возвращает список заявок, попадающих в выбранный период отчёта.
 * Фильтрация по createdAt — сравниваем строки «YYYY-MM-DD» лексикографически,
 * что эквивалентно хронологическому порядку.
 */
function getReportTasks() {
    const startIso = getPeriodStartIso();
    if (!startIso) return tasks.slice();
    return tasks.filter(t => t.createdAt >= startIso);
}

/**
 * Пересчитывает сводку и обновляет значения в DOM.
 * Включает процент выполненных от общего числа за период.
 */
function updateReport() {
    const list = getReportTasks();

    const total    = list.length;
    const done     = list.filter(t => t.status === 'выполнена').length;
    const progress = list.filter(t => t.status === 'в работе').length;
    const newCount = list.filter(t => t.status === 'новая').length;

    // Процент выполненных от общего числа за период.
    // При total = 0 показываем «0%» (без деления на ноль / NaN).
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    reportTotalEl.textContent    = total;
    reportDoneEl.textContent     = done;
    reportProgressEl.textContent = progress;
    reportNewEl.textContent      = newCount;
    reportPercentEl.textContent  = percent + '%';
}

/* При смене периода — пересчитываем отчёт */
reportPeriodSelect.addEventListener('change', () => {
    const v = reportPeriodSelect.value;
    reportPeriod = (v === 'today' || v === 'week' || v === 'month' || v === 'all') ? v : 'all';
    updateReport();
});

/* =========================================================
   12. Инициализация
   ========================================================= */
updateGreeting();
taskFilterSelect.value = 'all';
reportPeriodSelect.value = 'all';
tasks = loadTasks();
renderList();  // ← здесь же updateCounters() и updateReport()