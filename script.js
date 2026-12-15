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
   8. Мои задачи — приоритет, сортировка, фильтр, даты, просрочка
   ========================================================= */
const TASKS_KEY    = 'tasks';
const SORT_KEY     = 'tasksSort';
const taskForm     = document.getElementById('taskForm');
const taskInput    = document.getElementById('taskInput');
const taskPriority = document.getElementById('taskPriority');
const taskList     = document.getElementById('taskList');
const taskCounter  = document.getElementById('taskCounter');
const taskClearAll = document.getElementById('taskClearAll');
const taskError    = document.getElementById('taskError');
const taskSortSelect = document.getElementById('taskSortSelect');
const filterBtns   = Array.from(document.querySelectorAll('.filter-btn'));

const PRIORITIES  = ['высокий', 'средний', 'низкий'];
const OVERDUE_DAYS = 7;   // «старше 7 дней» = overdue

let sortOrder    = (lsGet(SORT_KEY) === 'oldest') ? 'oldest' : 'newest';
let filterStatus = 'all';  // 'all' | 'active' | 'done'

/**
 * Задача — объект:
 * {
 *   id:        "уникальный идентификатор",
 *   text:      "текст задачи",
 *   done:      false,
 *   createdAt: "2026-12-15",         // ISO-строка
 *   priority:  "высокий" | "средний" | "низкий"
 * }
 */
let tasks = [];

/* --- Даты --- */
function makeDate() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
}

// Парсим "YYYY-MM-DD" в локальную полночь (не UTC — иначе дата «съезжает»)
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

// "15 декабря 2026" — через toLocaleDateString('ru-RU', ...) + убираем " г."
function formatCreatedAt(iso) {
    const date = parseIsoDate(iso);
    return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).replace(/\s*г\.\s*$/, '');
}

// Правильные русские формы: "день", "дня", "дней"
function pluralDays(n) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return 'день';
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return 'дня';
    return 'дней';
}

// Сколько полных дней прошло с createdAt (0 для «сегодня»)
function daysSince(iso) {
    const created = parseIsoDate(iso);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    created.setHours(0, 0, 0, 0);
    const msPerDay = 24 * 60 * 60 * 1000;
    let diff = Math.round((today - created) / msPerDay);
    if (diff < 0) diff = 0;
    return diff;
}

// "сегодня" | "1 день назад" | "3 дня назад" | "5 дней назад"
function daysAgoText(iso) {
    const diff = daysSince(iso);
    if (diff === 0) return 'сегодня';
    return diff + ' ' + pluralDays(diff) + ' назад';
}

// Просрочена ли задача: не выполнена И старше 7 дней
function isOverdue(task) {
    if (!task || task.done) return false;
    return daysSince(task.createdAt) > OVERDUE_DAYS;
}

/* --- Утилиты --- */
function makeId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function normalizePriority(p) {
    return PRIORITIES.includes(p) ? p : 'средний';
}

function loadTasks() {
    try {
        const raw = lsGet(TASKS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter(t => t && typeof t.text === 'string' && typeof t.id === 'string')
            .map(t => ({
                id: t.id,
                text: t.text,
                done: !!t.done,
                createdAt: (typeof t.createdAt === 'string' && t.createdAt)
                    ? t.createdAt
                    : makeDate(),
                priority: normalizePriority(t.priority)
            }));
    } catch (e) {
        return [];
    }
}
function saveTasks() {
    try { lsSet(TASKS_KEY, JSON.stringify(tasks)); } catch (e) {}
}

function getVisibleTasks() {
    let list = tasks.slice();
    if (filterStatus === 'done') {
        list = list.filter(t => t.done);
    } else if (filterStatus === 'active') {
        list = list.filter(t => !t.done);
    }
    list.sort((a, b) => {
        const cmp = a.createdAt.localeCompare(b.createdAt);
        return sortOrder === 'newest' ? -cmp : cmp;
    });
    return list;
}

function updateCounter() {
    const total = tasks.length;
    taskClearAll.hidden = total === 0;
    if (filterStatus === 'all') {
        taskCounter.textContent = 'Всего задач: ' + total;
    } else if (filterStatus === 'done') {
        const doneCount = tasks.filter(t => t.done).length;
        taskCounter.textContent = 'Выполнено: ' + doneCount + ' из ' + total;
    } else {
        const activeCount = tasks.filter(t => !t.done).length;
        taskCounter.textContent = 'Активных: ' + activeCount + ' из ' + total;
    }
}

function updateEmptyState() {
    if (taskList.children.length === 0) {
        if (tasks.length === 0) {
            taskList.dataset.empty = 'Пока нет задач — добавьте первую ✨';
        } else if (filterStatus === 'done') {
            taskList.dataset.empty = 'Пока нет выполненных задач';
        } else if (filterStatus === 'active') {
            taskList.dataset.empty = 'Все задачи выполнены 🎉';
        } else {
            taskList.dataset.empty = 'Пока нет задач — добавьте первую ✨';
        }
    } else {
        delete taskList.dataset.empty;
    }
}

/* --- Ошибка валидации --- */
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
function hasDuplicate(text) {
    const lower = text.toLowerCase();
    return tasks.some(t => t.text.toLowerCase() === lower);
}

taskInput.addEventListener('invalid', (e) => {
    e.preventDefault();
    if (taskInput.validity.tooShort) {
        showTaskError('Задача должна содержать минимум 3 символа');
    } else {
        showTaskError('Введите текст задачи');
    }
});
taskInput.addEventListener('input', () => {
    if (taskInput.value.trim()) clearTaskError();
});

/* --- Редактирование по двойному клику --- */
function startEdit(li, task) {
    const textEl = li.querySelector('.task-text');
    if (!textEl) return;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-edit-input';
    input.value = task.text;
    input.maxLength = 200;
    input.setAttribute('aria-label', 'Редактировать задачу');

    textEl.parentNode.replaceChild(input, textEl);
    input.focus();
    input.select();

    let finished = false;
    const finish = (save) => {
        if (finished) return;
        finished = true;

        if (save) {
            const newText = input.value.trim();
            if (newText && newText !== task.text) {
                task.text = newText;
                saveTasks();
            }
        }

        const newSpan = document.createElement('span');
        newSpan.className = 'task-text' + (task.done ? ' done' : '');
        newSpan.textContent = task.text;
        newSpan.title = 'Двойной клик для редактирования';
        newSpan.addEventListener('dblclick', () => startEdit(li, task));
        input.parentNode.replaceChild(newSpan, input);
    };

    input.addEventListener('blur', () => finish(true));
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
}

/* --- Создание <li> --- */
function createTaskElement(task) {
    const li = document.createElement('li');
    const overdue = isOverdue(task);
    li.className = 'task-item'
        + (task.done ? ' is-done' : '')
        + (overdue ? ' overdue' : '');
    li.dataset.id = task.id;

    const prioClass =
        task.priority === 'высокий' ? 'priority-high' :
        task.priority === 'низкий'  ? 'priority-low'  :
                                      'priority-medium';

    const prettyDate = formatCreatedAt(task.createdAt);
    const agoText = daysAgoText(task.createdAt);

    li.innerHTML = `
        <input type="checkbox" class="task-check"
               ${task.done ? 'checked' : ''}
               aria-label="Отметить выполненной"
               title="Отметить выполненной">
        <div class="task-body">
            <div class="task-title-row">
                <span class="task-text${task.done ? ' done' : ''}"
                      title="Двойной клик для редактирования">${escapeHtml(task.text)}</span>
                <span class="task-priority-badge ${prioClass}"
                      title="Приоритет">${escapeHtml(task.priority)}</span>
            </div>
            <span class="task-date-row">
                <span class="task-date" title="Дата создания">📅 ${escapeHtml(prettyDate)}</span>
                <span class="task-ago" title="Прошло с момента создания">· ${escapeHtml(agoText)}</span>
                <span class="task-overdue-badge"
                      title="Не выполнена более ${OVERDUE_DAYS} дней">⚠️ Просрочено</span>
            </span>
        </div>
        <button type="button" class="task-delete" aria-label="Удалить задачу">Удалить</button>
    `;

    const checkEl = li.querySelector('.task-check');
    const textEl  = li.querySelector('.task-text');
    const delBtn  = li.querySelector('.task-delete');

    checkEl.addEventListener('change', () => {
        task.done = checkEl.checked;
        li.classList.toggle('is-done', task.done);
        // при смене статуса пересчитываем «просрочено»
        li.classList.toggle('overdue', isOverdue(task));
        const span = li.querySelector('.task-text');
        if (span) span.classList.toggle('done', task.done);
        saveTasks();

        if (filterStatus !== 'all') {
            li.remove();
            updateCounter();
            updateEmptyState();
        }
    });

    textEl.addEventListener('dblclick', () => startEdit(li, task));

    delBtn.addEventListener('click', () => {
        tasks = tasks.filter(t => t.id !== task.id);
        saveTasks();
        li.remove();
        updateCounter();
        updateEmptyState();
    });

    return li;
}

function renderList(newlyAddedId = null) {
    taskList.innerHTML = '';
    const visible = getVisibleTasks();
    visible.forEach(task => {
        const li = createTaskElement(task);
        if (newlyAddedId && task.id === newlyAddedId) {
            li.classList.add('task-item-new');
        }
        taskList.appendChild(li);
    });
    updateCounter();
    updateEmptyState();
}

/* --- Добавление задачи --- */
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const text = taskInput.value.trim();

    if (!text) {
        showTaskError('Введите текст задачи');
        taskInput.focus();
        return;
    }
    if (text.length < 3) {
        showTaskError('Задача должна содержать минимум 3 символа');
        taskInput.focus();
        return;
    }
    if (hasDuplicate(text)) {
        showTaskError('Такая задача уже есть');
        taskInput.focus();
        return;
    }

    clearTaskError();

    // Если активен фильтр «выполненные» — новая (невыполненная) задача была бы скрыта.
    if (filterStatus === 'done') {
        filterStatus = 'all';
        filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
    }

    const task = {
        id: makeId(),
        text: text,
        done: false,
        createdAt: makeDate(),
        priority: normalizePriority(taskPriority.value)
    };

    tasks.push(task);
    saveTasks();
    renderList(task.id);

    taskInput.value = '';
    taskPriority.value = 'средний';
    taskInput.focus();
});

/* --- Очистка всего списка --- */
taskClearAll.addEventListener('click', () => {
    if (!tasks.length) return;
    tasks = [];
    saveTasks();
    taskList.innerHTML = '';
    updateCounter();
    updateEmptyState();
});

/* --- Сортировка через выпадающий список --- */
taskSortSelect.addEventListener('change', () => {
    sortOrder = taskSortSelect.value === 'oldest' ? 'oldest' : 'newest';
    lsSet(SORT_KEY, sortOrder);
    renderList();
});

/* --- Фильтр --- */
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterStatus = btn.dataset.filter;
        filterBtns.forEach(b => b.classList.toggle('active', b === btn));
        renderList();
    });
});

/* =========================================================
   9. Инициализация
   ========================================================= */
updateGreeting();
taskSortSelect.value = sortOrder;
tasks = loadTasks();
renderList();