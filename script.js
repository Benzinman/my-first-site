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

/* --- DOM-ссылки --- */
const taskForm            = document.getElementById('taskForm');
const taskInput           = document.getElementById('taskInput');
const taskStatus          = document.getElementById('taskStatus');
const taskError           = document.getElementById('taskError');
const taskSearch          = document.getElementById('taskSearch');
const taskFilterSelect    = document.getElementById('taskFilterSelect');
const taskTableBody       = document.getElementById('taskTableBody');
const taskTableWrapper    = document.getElementById('taskTableWrapper');
const taskEmpty           = document.getElementById('taskEmpty');
const counterNewEl        = document.getElementById('counterNew');
const counterInProgressEl = document.getElementById('counterInProgress');
const counterDoneEl       = document.getElementById('counterDone');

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
        updateCounters();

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
        updateCounters();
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
    updateCounters();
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

    // Если активный фильтр не совпадает с новой заявкой — показываем «Все»,
    // чтобы пользователь гарантированно увидел добавленное.
    if (filterStatus !== 'all' && task.status !== filterStatus) {
        filterStatus = 'all';
        taskFilterSelect.value = 'all';
    }

    // Если поиск активен и новая заявка не подходит под запрос — очищаем поиск,
    // чтобы пользователь увидел результат добавления.
    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        searchQuery = '';
        taskSearch.value = '';
    }

    renderList();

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
   9. Инициализация
   ========================================================= */
updateGreeting();
taskFilterSelect.value = 'all';
tasks = loadTasks();
renderList();