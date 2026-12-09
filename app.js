document.addEventListener('DOMContentLoaded', () => {
  Theme.init();

  // ===== ابزار =====
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fa = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ===== ناوبری =====
  function switchView(name) {
    $$('.view').forEach(v => v.classList.remove('active'));
    $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === name));
    const target = $('#view-' + name);
    if (target) target.classList.add('active');
    $('#sidebar').classList.remove('open');

    if (name === 'dashboard') renderDashboard();
    if (name === 'tasks') renderTasks();
    if (name === 'reminders') renderReminders();
    if (name === 'notes') renderNotes();
    if (name === 'calendar') renderCalendar();
    if (name === 'settings') renderSettings();
  }

  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#themeToggle').addEventListener('click', Theme.toggle);

  // تاریخ امروز در هدر
  $('#todayDate').textContent = Calendar.formatFull();

  // ===== کارها =====
  function getTasks() { return Storage.getTasks(); }
  function saveTasks(t) { Storage.setTasks(t); }

  function taskElement(task, { compact = false } = {}) {
    const el = document.createElement('div');
    el.className = 'task-item ' + task.status;
    const metaParts = [];
    if (task.date) metaParts.push(Calendar.format(
      ...task.date.split('-').map(Number)
    ));
    if (task.time) metaParts.push('ساعت ' + task.time);
    el.innerHTML = `
      <span class="priority-dot priority-${task.priority}"></span>
      <div class="task-info">
        <div class="task-title">${escapeHtml(task.title)}</div>
        <div class="task-meta">${metaParts.map(escapeHtml).join(' • ')}</div>
      </div>
      <div class="task-actions">
        <button class="icon-btn check" title="انجام شد" data-act="done">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
        <button class="icon-btn cross" title="رد شد" data-act="skip">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <button class="icon-btn delete" title="حذف" data-act="delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    `;
    el.querySelector('[data-act="done"]').addEventListener('click', () => {
      task.status = task.status === 'done' ? 'pending' : 'done';
      updateTask(task);
    });
    el.querySelector('[data-act="skip"]').addEventListener('click', () => {
      task.status = task.status === 'skipped' ? 'pending' : 'skipped';
      updateTask(task);
    });
    el.querySelector('[data-act="delete"]').addEventListener('click', () => {
      const all = getTasks().filter(t => t.id !== task.id);
      saveTasks(all);
      refreshAll();
      toast('کار حذف شد');
    });
    return el;
  }

  function updateTask(task) {
    const all = getTasks().map(t => t.id === task.id ? task : t);
    saveTasks(all);
    refreshAll();
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // فرم افزودن کار
  $('#taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#taskTitle').value.trim();
    if (!title) return;
    const date = $('#taskDate').value; // yyyy-mm-dd میلادی
    const g = date.split('-').map(Number);
    const j = Calendar.toJalali(g[0], g[1], g[2]);
    const task = {
      id: uid(),
      title,
      priority: $('#taskPriority').value,
      status: 'pending',
      date: Calendar.toKey(j.jy, j.jm, j.jd),
      time: $('#taskTime').value || '',
      createdAt: Date.now()
    };
    const all = getTasks(); all.push(task); saveTasks(all);
    e.target.reset();
    $('#taskPriority').value = 'medium';
    refreshAll();
    toast('کار اضافه شد');
  });

  // تاریخ پیش‌فرض فرم کار = امروز
  const now = new Date();
  $('#taskDate').value = now.toISOString().slice(0, 10);

  let currentFilter = 'all';
  $$('.filter-btn').forEach(b => {
    b.addEventListener('click', () => {
      currentFilter = b.dataset.filter;
      $$('.filter-btn').forEach(x => x.classList.toggle('active', x === b));
      renderTasks();
    });
  });

  function renderTasks() {
    const list = $('#tasksList');
    list.innerHTML = '';
    let tasks = getTasks().sort((a, b) => {
      const order = { pending: 0, done: 1, skipped: 2 };
      return order[a.status] - order[b.status] || b.createdAt - a.createdAt;
    });
    if (currentFilter !== 'all') tasks = tasks.filter(t => t.status === currentFilter);
    if (!tasks.length) {
      list.innerHTML = '<div class="empty-state">کاری برای نمایش وجود ندارد</div>';
      return;
    }
    tasks.forEach(t => list.appendChild(taskElement(t)));
  }

  // ===== داشبورد =====
  function renderDashboard() {
    const todayKey = Calendar.todayKey();
    const tasks = getTasks().filter(t => t.date === todayKey);
    const done = tasks.filter(t => t.status === 'done').length;
    const reminders = Storage.getReminders().filter(r => !r.done);
    $('#statTasksTotal').textContent = fa(tasks.length);
    $('#statTasksDone').textContent = fa(done);
    $('#statReminders').textContent = fa(reminders.length);
    const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    $('#progressPercent').textContent = fa(pct) + '٪';
    $('#progressFill').style.width = pct + '%';

    const list = $('#dashboardTasks');
    list.innerHTML = '';
    if (!tasks.length) {
      list.innerHTML = '<div class="empty-state">برای امروز کاری ثبت نشده</div>';
    } else {
      tasks.forEach(t => list.appendChild(taskElement(t)));
    }
  }

  // ===== یادآوری‌ها =====
  $('#reminderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#reminderTitle').value.trim();
    if (!title) return;
    const date = $('#reminderDate').value;
    const g = date.split('-').map(Number);
    const j = Calendar.toJalali(g[0], g[1], g[2]);
    const reminder = {
      id: uid(),
      title,
      description: $('#reminderDesc').value.trim(),
      date: Calendar.toKey(j.jy, j.jm, j.jd),
      time: $('#reminderTime').value,
      done: false,
      createdAt: Date.now()
    };
    const all = Storage.getReminders(); all.push(reminder);
    Storage.setReminders(all);
    e.target.reset();
    $('#reminderDate').value = now.toISOString().slice(0, 10);
    refreshAll();
    toast('یادآوری ثبت شد');
  });
  $('#reminderDate').value = now.toISOString().slice(0, 10);

  function renderReminders() {
    const list = $('#remindersList');
    list.innerHTML = '';
    const items = Storage.getReminders().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
    });
    if (!items.length) {
      list.innerHTML = '<div class="empty-state">یادآوری‌ای ثبت نشده</div>';
      return;
    }
    items.forEach(r => {
      const el = document.createElement('div');
      el.className = 'reminder-item' + (r.done ? ' done' : '');
      const dParts = r.date.split('-').map(Number);
      el.innerHTML = `
        <div class="reminder-body">
          <div class="reminder-title">${escapeHtml(r.title)}</div>
          ${r.description ? `<div class="reminder-desc">${escapeHtml(r.description)}</div>` : ''}
          <div class="reminder-time">${escapeHtml(Calendar.format(...dParts))} • ساعت ${escapeHtml(r.time)}</div>
        </div>
        <div class="task-actions">
          <button class="icon-btn check" title="انجام شد" data-act="toggle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
          <button class="icon-btn delete" title="حذف" data-act="delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      `;
      el.querySelector('[data-act="toggle"]').addEventListener('click', () => {
        r.done = !r.done;
        const all = Storage.getReminders().map(x => x.id === r.id ? r : x);
        Storage.setReminders(all);
        refreshAll();
      });
      el.querySelector('[data-act="delete"]').addEventListener('click', () => {
        const all = Storage.getReminders().filter(x => x.id !== r.id);
        Storage.setReminders(all);
        refreshAll();
        toast('یادآوری حذف شد');
      });
      list.appendChild(el);
    });
  }

  // ===== یادداشت‌ها =====
  $('#noteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#noteTitle').value.trim();
    if (!title) return;
    const note = {
      id: uid(),
      title,
      body: $('#noteBody').value.trim(),
      pinned: false,
      createdAt: Date.now()
    };
    const all = Storage.getNotes(); all.push(note);
    Storage.setNotes(all);
    e.target.reset();
    refreshAll();
    toast('یادداشت ذخیره شد');
  });

  function renderNotes() {
    const grid = $('#notesList');
    grid.innerHTML = '';
    const notes = Storage.getNotes().sort((a, b) =>
      (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt
    );
    if (!notes.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">یادداشتی وجود ندارد</div>';
      return;
    }
    notes.forEach(n => {
      const el = document.createElement('div');
      el.className = 'note-card' + (n.pinned ? ' pinned' : '');
      el.innerHTML = `
        <div class="note-actions">
          <button class="icon-btn pin-btn ${n.pinned ? 'active' : ''}" title="سنجاق">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
          </button>
          <button class="icon-btn delete" title="حذف">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
        <div class="note-title">${escapeHtml(n.title)}</div>
        ${n.body ? `<div class="note-body">${escapeHtml(n.body)}</div>` : ''}
      `;
      el.querySelector('.pin-btn').addEventListener('click', () => {
        n.pinned = !n.pinned;
        const all = Storage.getNotes().map(x => x.id === n.id ? n : x);
        Storage.setNotes(all);
        refreshAll();
      });
      el.querySelector('.delete').addEventListener('click', () => {
        const all = Storage.getNotes().filter(x => x.id !== n.id);
        Storage.setNotes(all);
        refreshAll();
        toast('یادداشت حذف شد');
      });
      grid.appendChild(el);
    });
  }

  // ===== تقویم =====
  let calYear, calMonth, calSelected;
  function renderCalendar() {
    if (!calYear) {
      const t = Calendar.today();
      calYear = t.jy; calMonth = t.jm;
      calSelected = Calendar.todayKey();
    }
    $('#calendarTitle').textContent = `${Calendar.PERSIAN_MONTHS[calMonth - 1]} ${fa(calYear)}`;

    const grid = $('#calendarGrid');
    grid.innerHTML = '';

    // نام روزهای هفته
    ['ش','ی','د','س','چ','پ','ج'].forEach(d => {
      const el = document.createElement('div');
      el.className = 'cal-day-name';
      el.textContent = d;
      grid.appendChild(el);
    });

    const firstWd = Calendar.firstWeekday(calYear, calMonth);
    const total = Calendar.daysInMonth(calYear, calMonth);
    const todayKey = Calendar.todayKey();

    for (let i = 0; i < firstWd; i++) {
      const el = document.createElement('div');
      el.className = 'cal-day empty';
      grid.appendChild(el);
    }
    const allTasks = getTasks();
    for (let d = 1; d <= total; d++) {
      const key = Calendar.toKey(calYear, calMonth, d);
      const el = document.createElement('div');
      el.className = 'cal-day';
      if (key === todayKey) el.classList.add('today');
      if (key === calSelected) el.classList.add('selected');
      el.textContent = fa(d);
      if (allTasks.some(t => t.date === key)) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        el.appendChild(dot);
      }
      el.addEventListener('click', () => {
        calSelected = key;
        renderCalendar();
        renderSelectedDayTasks();
      });
      grid.appendChild(el);
    }
    renderSelectedDayTasks();
  }

  function renderSelectedDayTasks() {
    const [jy, jm, jd] = calSelected.split('-').map(Number);
    $('#calendarDayTitle').textContent = 'کارهای ' + Calendar.format(jy, jm, jd);
    const list = $('#calendarDayTasks');
    list.innerHTML = '';
    const tasks = getTasks().filter(t => t.date === calSelected);
    if (!tasks.length) {
      list.innerHTML = '<div class="empty-state">کاری برای این روز ثبت نشده</div>';
      return;
    }
    tasks.forEach(t => list.appendChild(taskElement(t)));
  }

  $('#prevMonth').addEventListener('click', () => {
    calMonth--; if (calMonth < 1) { calMonth = 12; calYear--; }
    renderCalendar();
  });
  $('#nextMonth').addEventListener('click', () => {
    calMonth++; if (calMonth > 12) { calMonth = 1; calYear++; }
    renderCalendar();
  });

  // ===== تنظیمات =====
  function renderSettings() {
    const theme = Storage.getTheme();
    document.querySelectorAll('.theme-opt').forEach(b => {
      b.classList.toggle('active', b.dataset.theme === theme);
      b.onclick = () => Theme.apply(b.dataset.theme);
    });
  }
  $('#exportBtn').addEventListener('click', () => {
    const data = Storage.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const t = Calendar.today();
    a.download = `dayflow-backup-${t.jy}-${t.jm}-${t.jd}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('پشتیبان دریافت شد');
  });
  $('#importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Storage.importAll(JSON.parse(reader.result));
        Theme.init();
        refreshAll();
        toast('پشتیبان بازیابی شد');
      } catch {
        toast('فایل نامعتبر است');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
  $('#clearAllBtn').addEventListener('click', () => {
    if (confirm('تمام اطلاعات پاک شود؟ این عمل قابل بازگشت نیست.')) {
      Storage.clearAll();
      Theme.apply('light');
      refreshAll();
      toast('همه اطلاعات پاک شد');
    }
  });

  // ===== رفرش همه =====
  function refreshAll() {
    const active = document.querySelector('.view.active')?.id.replace('view-', '');
    if (active === 'dashboard') renderDashboard();
    if (active === 'tasks') renderTasks();
    if (active === 'reminders') renderReminders();
    if (active === 'notes') renderNotes();
    if (active === 'calendar') renderCalendar();
    if (active === 'settings') renderSettings();
  }

  // شروع
  renderDashboard();
});