const Storage = (() => {
  const KEYS = {
    tasks: 'dayflow_tasks',
    notes: 'dayflow_notes',
    reminders: 'dayflow_reminders',
    theme: 'dayflow_theme'
  };

  function get(key, fallback = []) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  return {
    getTasks:      () => get(KEYS.tasks),
    setTasks:      (v) => set(KEYS.tasks, v),
    getNotes:      () => get(KEYS.notes),
    setNotes:      (v) => set(KEYS.notes, v),
    getReminders:  () => get(KEYS.reminders),
    setReminders:  (v) => set(KEYS.reminders, v),
    getTheme:      () => localStorage.getItem(KEYS.theme) || 'light',
    setTheme:      (v) => localStorage.setItem(KEYS.theme, v),
    exportAll() {
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        tasks: this.getTasks(),
        notes: this.getNotes(),
        reminders: this.getReminders(),
        theme: this.getTheme()
      };
    },
    importAll(data) {
      if (!data || typeof data !== 'object') throw new Error('فایل نامعتبر');
      if (Array.isArray(data.tasks)) this.setTasks(data.tasks);
      if (Array.isArray(data.notes)) this.setNotes(data.notes);
      if (Array.isArray(data.reminders)) this.setReminders(data.reminders);
      if (data.theme) this.setTheme(data.theme);
    },
    clearAll() {
      Object.values(KEYS).forEach(k => localStorage.removeItem(k));
    }
  };
})();