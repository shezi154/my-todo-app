import { useState, useEffect } from "react";

const STORAGE_KEY = "todo-app-tasks";

const categories = [
  { id: "all", label: "All", emoji: "📋" },
  { id: "personal", label: "Personal", emoji: "🏠" },
  { id: "work", label: "Work", emoji: "💼" },
  { id: "shopping", label: "Shopping", emoji: "🛒" },
];

const priorityConfig = {
  high: { label: "High", color: "#ef4444", bg: "#fef2f2" },
  medium: { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
  low: { label: "Low", color: "#10b981", bg: "#f0fdf4" },
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [priority, setPriority] = useState("medium");
  const [taskCategory, setTaskCategory] = useState("personal");
  const [filter, setFilter] = useState("all");
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [search, setSearch] = useState("");
  const [notifPermission, setNotifPermission] = useState("default");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setTasks(JSON.parse(saved));
    // Request notification permission
    if ("Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  // Check reminders every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      tasks.forEach((task) => {
        if (task.done || !task.dueDate || !task.dueTime || task.reminded) return;
        const taskTime = new Date(`${task.dueDate}T${task.dueTime}`);
        const diff = taskTime - now;
        // Notify if within 1 minute
        if (diff <= 60000 && diff > 0) {
          sendNotification(task);
          setTasks((prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, reminded: true } : t))
          );
        }
        // Overdue
        if (diff < 0 && !task.overdue) {
          setTasks((prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, overdue: true } : t))
          );
        }
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [tasks]);

  const sendNotification = (task) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("⏰ Task Reminder!", {
        body: task.text,
        icon: "https://cdn-icons-png.flaticon.com/512/1055/1055183.png",
      });
    }
  };

  const requestNotifPermission = async () => {
    if ("Notification" in window) {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }
  };

  const addTask = () => {
    if (!input.trim()) return;
    setTasks([
      {
        id: Date.now(),
        text: input.trim(),
        done: false,
        priority,
        category: taskCategory,
        createdAt: new Date().toLocaleDateString(),
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        reminded: false,
        overdue: false,
      },
      ...tasks,
    ]);
    setInput("");
    setDueDate("");
    setDueTime("");
  };

  const toggleTask = (id) =>
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const deleteTask = (id) => setTasks(tasks.filter((t) => t.id !== id));
  const startEdit = (task) => { setEditId(task.id); setEditText(task.text); };
  const saveEdit = (id) => {
    if (!editText.trim()) return;
    setTasks(tasks.map((t) => (t.id === id ? { ...t, text: editText.trim() } : t)));
    setEditId(null);
  };
  const clearCompleted = () => setTasks(tasks.filter((t) => !t.done));

  const isOverdue = (task) => {
    if (!task.dueDate || task.done) return false;
    const due = new Date(`${task.dueDate}T${task.dueTime || "23:59"}`);
    return due < new Date();
  };

  const formatDue = (task) => {
    if (!task.dueDate) return null;
    const due = new Date(`${task.dueDate}T${task.dueTime || "00:00"}`);
    return due.toLocaleString("en-US", { month: "short", day: "numeric", hour: task.dueTime ? "2-digit" : undefined, minute: task.dueTime ? "2-digit" : undefined });
  };

  const filteredTasks = tasks.filter((t) => {
    const catMatch = activeCategory === "all" || t.category === activeCategory;
    const statusMatch = filter === "all" ? true : filter === "pending" ? !t.done : filter === "done" ? t.done : isOverdue(t);
    const searchMatch = t.text.toLowerCase().includes(search.toLowerCase());
    return catMatch && statusMatch && searchMatch;
  });

  const doneCount = tasks.filter((t) => t.done).length;
  const overdueCount = tasks.filter((t) => isOverdue(t)).length;
  const totalCount = tasks.length;
  const progress = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  return (
    <div style={styles.page}>
      {/* Notification Banner */}
      {notifPermission !== "granted" && (
        <div style={styles.notifBanner}>
          <span>🔔 Enable notifications to get task reminders</span>
          <button onClick={requestNotifPermission} style={styles.notifBtn}>Enable</button>
        </div>
      )}

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <span style={styles.logo}>✅</span>
          <div>
            <h1 style={styles.title}>My Task List</h1>
            <p style={styles.subtitle}>Track your daily work</p>
          </div>
          {overdueCount > 0 && (
            <div style={styles.overdueBadge}>⚠️ {overdueCount} overdue</div>
          )}
        </div>
        <div style={styles.progressWrap}>
          <div style={styles.progressRow}>
            <span style={styles.progressLabel}>{doneCount}/{totalCount} tasks done</span>
            <span style={styles.progressPct}>{progress}%</span>
          </div>
          <div style={styles.progressBg}>
            <div style={{ ...styles.progressFill, width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div style={styles.searchWrap}>
        <span style={styles.searchIcon}>🔍</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          style={styles.searchInput}
        />
        {search && (
          <button onClick={() => setSearch("")} style={styles.searchClear}>✕</button>
        )}
      </div>

      {/* Category Tabs */}
      <div style={styles.categoryRow}>
        {categories.map((cat) => (
          <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
            style={{ ...styles.catBtn, ...(activeCategory === cat.id ? styles.catBtnActive : {}) }}>
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>

      {/* Add Task */}
      <div style={styles.addCard}>
        <p style={styles.addTitle}>Add New Task</p>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), addTask())}
          placeholder="Write your task here..."
          style={styles.textarea}
          rows={2}
        />
        {/* Due Date & Time */}
        <div style={styles.dateTimeRow}>
          <div style={styles.selectGroup}>
            <label style={styles.selectLabel}>📅 Due Date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              style={styles.dateInput} min={new Date().toISOString().split("T")[0]} />
          </div>
          <div style={styles.selectGroup}>
            <label style={styles.selectLabel}>⏰ Due Time</label>
            <input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)}
              style={styles.dateInput} />
          </div>
        </div>
        <div style={styles.addOptions}>
          <div style={styles.selectGroup}>
            <label style={styles.selectLabel}>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} style={styles.select}>
              <option value="high">🔴 High</option>
              <option value="medium">🟡 Medium</option>
              <option value="low">🟢 Low</option>
            </select>
          </div>
          <div style={styles.selectGroup}>
            <label style={styles.selectLabel}>Category</label>
            <select value={taskCategory} onChange={(e) => setTaskCategory(e.target.value)} style={styles.select}>
              <option value="personal">🏠 Personal</option>
              <option value="work">💼 Work</option>
              <option value="shopping">🛒 Shopping</option>
            </select>
          </div>
          <button onClick={addTask} style={styles.addBtn}>+ Add Task</button>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={styles.filterRow}>
        {["all", "pending", "done", "overdue"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ ...styles.filterBtn, ...(filter === f ? styles.filterBtnActive : {}) }}>
            {f === "all" ? "🗂 All" : f === "pending" ? "⏳ Pending" : f === "done" ? "✅ Done" : "⚠️ Overdue"}
          </button>
        ))}
        {doneCount > 0 && (
          <button onClick={clearCompleted} style={styles.clearBtn}>🗑 Clear Done</button>
        )}
      </div>

      {/* Task List */}
      <div style={styles.list}>
        {filteredTasks.length === 0 && (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>{search ? "🔍" : "📭"}</div>
            <p style={styles.emptyText}>{search ? `No results for "${search}"` : "No tasks here"}</p>
            <p style={styles.emptyHint}>{search ? "Try a different search" : "Add a new task above"}</p>
          </div>
        )}
        {filteredTasks.map((task) => {
          const pri = priorityConfig[task.priority];
          const catObj = categories.find((c) => c.id === task.category);
          const overdue = isOverdue(task);
          const dueStr = formatDue(task);
          return (
            <div key={task.id} style={{
              ...styles.taskCard,
              ...(task.done ? styles.taskDone : {}),
              ...(overdue ? styles.taskOverdue : {}),
              borderLeft: `4px solid ${overdue ? "#ef4444" : pri.color}`,
            }}>
              <div style={styles.taskTop}>
                <button onClick={() => toggleTask(task.id)}
                  style={{ ...styles.checkbox, background: task.done ? "#6366f1" : "#fff", borderColor: task.done ? "#6366f1" : "#d1d5db" }}>
                  {task.done && <span style={styles.checkmark}>✓</span>}
                </button>
                <div style={styles.taskBody}>
                  {editId === task.id ? (
                    <div style={styles.editRow}>
                      <input value={editText} onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && saveEdit(task.id)}
                        style={styles.editInput} autoFocus />
                      <button onClick={() => saveEdit(task.id)} style={styles.saveBtn}>Save</button>
                      <button onClick={() => setEditId(null)} style={styles.cancelBtn}>Cancel</button>
                    </div>
                  ) : (
                    <p style={{ ...styles.taskText, textDecoration: task.done ? "line-through" : "none", color: task.done ? "#9ca3af" : "#1f2937" }}>
                      {task.text}
                    </p>
                  )}
                  <div style={styles.taskMeta}>
                    <span style={{ ...styles.badge, background: pri.bg, color: pri.color }}>
                      {task.priority === "high" ? "🔴" : task.priority === "medium" ? "🟡" : "🟢"} {pri.label}
                    </span>
                    <span style={styles.catBadge}>{catObj?.emoji} {catObj?.label}</span>
                    {dueStr && (
                      <span style={{ ...styles.dueBadge, background: overdue ? "#fef2f2" : "#eff6ff", color: overdue ? "#ef4444" : "#3b82f6" }}>
                        {overdue ? "⚠️ Overdue · " : "📅 "}{dueStr}
                      </span>
                    )}
                    <span style={styles.dateText}>{task.createdAt}</span>
                  </div>
                </div>
                <div style={styles.taskActions}>
                  {!task.done && <button onClick={() => startEdit(task)} style={styles.editBtn}>✏️</button>}
                  <button onClick={() => deleteTask(task.id)} style={styles.delBtn}>🗑️</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p style={styles.footer}>Your tasks are saved 🔒</p>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", padding: "20px 16px 40px", fontFamily: "'Segoe UI', Arial, sans-serif" },
  notifBanner: { background: "rgba(255,200,0,0.2)", border: "1px solid rgba(255,200,0,0.4)", borderRadius: "12px", padding: "10px 16px", marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#fff", fontSize: "13px" },
  notifBtn: { padding: "5px 14px", background: "#fbbf24", border: "none", borderRadius: "8px", fontWeight: "700", cursor: "pointer", fontSize: "12px" },
  header: { background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", borderRadius: "20px", padding: "20px", marginBottom: "16px", border: "1px solid rgba(255,255,255,0.2)" },
  headerTop: { display: "flex", alignItems: "center", gap: "14px", marginBottom: "16px" },
  logo: { fontSize: "36px" },
  title: { margin: 0, fontSize: "26px", fontWeight: "800", color: "#fff" },
  subtitle: { margin: "2px 0 0", fontSize: "13px", color: "rgba(255,255,255,0.8)" },
  overdueBadge: { marginLeft: "auto", background: "#ef4444", color: "#fff", padding: "4px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "700" },
  progressWrap: { width: "100%" },
  progressRow: { display: "flex", justifyContent: "space-between", marginBottom: "6px" },
  progressLabel: { fontSize: "12px", color: "rgba(255,255,255,0.9)" },
  progressPct: { fontSize: "12px", color: "#fff", fontWeight: "700" },
  progressBg: { background: "rgba(255,255,255,0.2)", borderRadius: "99px", height: "8px", overflow: "hidden" },
  progressFill: { height: "100%", background: "linear-gradient(90deg, #a5f3fc, #6ee7b7)", borderRadius: "99px", transition: "width 0.4s ease" },
  searchWrap: { display: "flex", alignItems: "center", background: "#fff", borderRadius: "14px", padding: "10px 14px", marginBottom: "14px", gap: "8px", boxShadow: "0 2px 10px rgba(0,0,0,0.1)" },
  searchIcon: { fontSize: "16px" },
  searchInput: { flex: 1, border: "none", outline: "none", fontSize: "15px", background: "transparent" },
  searchClear: { background: "none", border: "none", cursor: "pointer", fontSize: "14px", color: "#9ca3af", padding: "0 4px" },
  categoryRow: { display: "flex", gap: "8px", marginBottom: "14px", overflowX: "auto", paddingBottom: "4px" },
  catBtn: { padding: "7px 14px", borderRadius: "20px", border: "2px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: "12px", cursor: "pointer", whiteSpace: "nowrap", fontWeight: "600" },
  catBtnActive: { background: "#fff", color: "#6366f1", border: "2px solid #fff" },
  addCard: { background: "#fff", borderRadius: "18px", padding: "18px", marginBottom: "14px", boxShadow: "0 4px 20px rgba(0,0,0,0.1)" },
  addTitle: { margin: "0 0 10px", fontSize: "14px", fontWeight: "700", color: "#374151" },
  textarea: { width: "100%", padding: "10px 12px", borderRadius: "10px", border: "2px solid #e5e7eb", fontSize: "15px", resize: "none", outline: "none", boxSizing: "border-box", fontFamily: "inherit" },
  dateTimeRow: { display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" },
  dateInput: { padding: "7px 10px", borderRadius: "8px", border: "2px solid #e5e7eb", fontSize: "13px", background: "#f9fafb", outline: "none", cursor: "pointer" },
  addOptions: { display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap", alignItems: "flex-end" },
  selectGroup: { display: "flex", flexDirection: "column", gap: "3px" },
  selectLabel: { fontSize: "11px", color: "#6b7280" },
  select: { padding: "7px 10px", borderRadius: "8px", border: "2px solid #e5e7eb", fontSize: "13px", cursor: "pointer", background: "#f9fafb", outline: "none" },
  addBtn: { padding: "9px 20px", background: "linear-gradient(135deg, #667eea, #764ba2)", color: "#fff", border: "none", borderRadius: "10px", fontSize: "14px", fontWeight: "700", cursor: "pointer", marginLeft: "auto", alignSelf: "flex-end" },
  filterRow: { display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" },
  filterBtn: { padding: "6px 14px", borderRadius: "20px", border: "2px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: "12px", cursor: "pointer", fontWeight: "600" },
  filterBtnActive: { background: "#fff", color: "#6366f1", border: "2px solid #fff" },
  clearBtn: { padding: "6px 14px", borderRadius: "20px", border: "2px solid rgba(239,68,68,0.5)", background: "rgba(239,68,68,0.15)", color: "#fca5a5", fontSize: "12px", cursor: "pointer", fontWeight: "600" },
  list: { display: "flex", flexDirection: "column", gap: "10px" },
  empty: { background: "rgba(255,255,255,0.1)", borderRadius: "18px", padding: "40px 20px", textAlign: "center" },
  emptyIcon: { fontSize: "48px", marginBottom: "10px" },
  emptyText: { color: "#fff", fontSize: "18px", fontWeight: "700", margin: "0 0 4px" },
  emptyHint: { color: "rgba(255,255,255,0.7)", fontSize: "13px", margin: 0 },
  taskCard: { background: "#fff", borderRadius: "14px", padding: "14px 16px", boxShadow: "0 2px 10px rgba(0,0,0,0.08)", transition: "opacity 0.2s" },
  taskDone: { opacity: 0.7 },
  taskOverdue: { background: "#fff5f5" },
  taskTop: { display: "flex", alignItems: "flex-start", gap: "12px" },
  checkbox: { width: "26px", height: "26px", borderRadius: "8px", border: "2px solid", cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" },
  checkmark: { color: "#fff", fontSize: "14px", fontWeight: "700" },
  taskBody: { flex: 1, minWidth: 0 },
  taskText: { margin: "0 0 6px", fontSize: "15px", lineHeight: "1.5", wordBreak: "break-word" },
  taskMeta: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" },
  badge: { padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: "700" },
  catBadge: { padding: "2px 8px", borderRadius: "99px", fontSize: "11px", background: "#f3f4f6", color: "#374151" },
  dueBadge: { padding: "2px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: "600" },
  dateText: { fontSize: "11px", color: "#9ca3af" },
  taskActions: { display: "flex", gap: "4px", flexShrink: 0 },
  editBtn: { background: "none", border: "none", cursor: "pointer", fontSize: "16px", padding: "2px 4px" },
  delBtn: { background: "none", border: "none", cursor: "pointer", fontSize: "16px", padding: "2px 4px" },
  editRow: { display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" },
  editInput: { flex: 1, padding: "6px 10px", borderRadius: "8px", border: "2px solid #6366f1", fontSize: "14px", outline: "none", minWidth: "120px" },
  saveBtn: { padding: "5px 12px", background: "#6366f1", color: "#fff", border: "none", borderRadius: "7px", fontSize: "12px", cursor: "pointer", fontWeight: "700" },
  cancelBtn: { padding: "5px 12px", background: "#f3f4f6", color: "#374151", border: "none", borderRadius: "7px", fontSize: "12px", cursor: "pointer" },
  footer: { textAlign: "center", color: "rgba(255,255,255,0.6)", fontSize: "12px", marginTop: "24px" },
};