const ENTRIES_KEY = "iaib_studypulse_entries_v3";
const GOAL_KEY = "iaib_studypulse_goal_v3";
const EXAM_KEY = "iaib_studypulse_exam_v3";

let chartRef = null;
let timerInterval = null;
let elapsedSeconds = 0;

function daysAgoIso(offsetDays) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  return dt.toISOString().split("T")[0];
}

function createSampleEntries() {
  return [
    { id: "e1", date: daysAgoIso(0), subject: "Math", topic: "Quadratic Equations", minutes: 60, confidence: 4 },
    { id: "e2", date: daysAgoIso(-1), subject: "Science", topic: "Chemical Reactions", minutes: 50, confidence: 2 },
    { id: "e3", date: daysAgoIso(-2), subject: "English", topic: "Reading Comprehension", minutes: 40, confidence: 5 },
    { id: "e4", date: daysAgoIso(-4), subject: "History", topic: "Modern World Timelines", minutes: 45, confidence: 3 },
    { id: "e5", date: daysAgoIso(-6), subject: "Math", topic: "Linear Equations", minutes: 70, confidence: 4 }
  ];
}

function getEntries() {
  const raw = localStorage.getItem(ENTRIES_KEY);
  if (!raw) {
    const defaults = createSampleEntries();
    setEntries(defaults);
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setEntries(list) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
}

function isInLast7Days(isoDate) {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date();
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const target = new Date(isoDate + "T12:00:00");
  return target >= start && target <= end;
}

// Pill selection helpers
function selectSubjectPill(subj) {
  document.getElementById("entrySubject").value = subj;
  document.querySelectorAll("#subjectPills .choice-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.subject === subj);
  });
}

function selectConfidencePill(conf) {
  document.getElementById("entryConfidence").value = String(conf);
  document.querySelectorAll("#confidencePills .conf-btn").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.conf) === Number(conf));
  });
}

function syncDurationChips(mins) {
  document.querySelectorAll("#durationChips .time-chip").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.mins) === Number(mins));
  });
}

// F1: Validation
function checkInputs(date, subject, topic, minutes, confidence) {
  if (!date) return "Please choose a valid date.";
  if (date > daysAgoIso(0)) return "Date cannot be in the future.";
  if (!subject) return "Please pick a subject.";
  if (!topic || topic.trim().length < 2) return "Enter a topic (at least 2 characters).";
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) return "Duration must be between 1 and 600 minutes.";
  if (!Number.isFinite(confidence) || confidence < 1 || confidence > 5) return "Confidence must be between 1 and 5.";
  return "";
}

// F6: Smart Alerts
function drawAlerts(allEntries, weekEntries, weekHours, goalHours) {
  const box = document.getElementById("alertsBox");
  const messages = [];

  if (allEntries.length === 0) {
    messages.push({ kind: "warn", text: "No sessions logged yet. Add one below to activate insights." });
  } else {
    const newestFirst = [...allEntries].sort((a, b) => b.date.localeCompare(a.date));
    const latest = new Date(newestFirst[0].date + "T00:00:00");
    const today = new Date(daysAgoIso(0) + "T00:00:00");
    const gapDays = Math.round((today - latest) / (1000 * 60 * 60 * 24));

    if (gapDays === 0) {
      messages.push({ kind: "good", text: "Streak Active: You logged a study session today." });
    } else if (gapDays === 1) {
      messages.push({ kind: "info", text: "Date Reminder: Last session was yesterday — keep the streak going." });
    } else {
      messages.push({ kind: "warn", text: `Date Alert: ${gapDays} days since your last logged session.` });
    }
  }

  const leftHours = +(goalHours - weekHours).toFixed(1);
  if (leftHours > 0) {
    messages.push({ kind: "info", text: `Goal Tracker: ${leftHours}h left to hit your ${goalHours}h weekly target.` });
  } else {
    messages.push({ kind: "good", text: `Goal Complete: You hit your ${goalHours}h target for the last 7 days!` });
  }

  const subjects = ["Math", "Science", "English", "History", "Geography"];
  const covered = new Set(weekEntries.map(e => e.subject));
  const missing = subjects.filter(s => !covered.has(s));
  if (missing.length > 0) {
    messages.push({ kind: "warn", text: `Untouched (7d): ${missing.join(", ")}.` });
  }

  box.innerHTML = messages
    .map(m => `<div class="alert alert-${m.kind}">${escapeText(m.text)}</div>`)
    .join("");
}

// F5: Dashboard & Chart
function drawDashboard(allEntries) {
  const goalHours = parseFloat(localStorage.getItem(GOAL_KEY)) || 14;
  document.getElementById("goalHoursInput").value = goalHours;

  const weekEntries = allEntries.filter(e => isInLast7Days(e.date));
  const totalMins = weekEntries.reduce((sum, e) => sum + Number(e.minutes), 0);
  const totalHrs = totalMins / 60;

  document.getElementById("statHours").textContent = `${totalHrs.toFixed(1)}h`;
  document.getElementById("statCount").textContent = String(weekEntries.length);

  if (weekEntries.length > 0) {
    const grouped = {};
    weekEntries.forEach(e => {
      if (!grouped[e.subject]) grouped[e.subject] = { sum: 0, n: 0 };
      grouped[e.subject].sum += Number(e.confidence);
      grouped[e.subject].n += 1;
    });

    let weakestText = "—";
    let minAvg = Infinity;
    for (const [subj, info] of Object.entries(grouped)) {
      const avg = info.sum / info.n;
      if (avg < minAvg) {
        minAvg = avg;
        weakestText = `${subj} (${avg.toFixed(1)}/5)`;
      }
    }
    document.getElementById("statWeakest").textContent = weakestText;
  } else {
    document.getElementById("statWeakest").textContent = "—";
  }

  const pct = Math.min(100, Math.round((totalHrs / goalHours) * 100));
  document.getElementById("goalPercentLabel").textContent = `${pct}% (${totalHrs.toFixed(1)}h / ${goalHours}h)`;
  document.getElementById("goalBarFill").style.width = `${pct}%`;

  const subjects = ["Math", "Science", "English", "History", "Geography"];
  const hoursData = subjects.map(subj => {
    const mins = weekEntries
      .filter(e => e.subject === subj)
      .reduce((acc, cur) => acc + Number(cur.minutes), 0);
    return +(mins / 60).toFixed(2);
  });

  const ctx = document.getElementById("hoursChart").getContext("2d");
  if (chartRef) chartRef.destroy();
  chartRef = new Chart(ctx, {
    type: "bar",
    data: {
      labels: subjects,
      datasets: [{
        label: "Hours (Last 7 Days)",
        data: hoursData,
        backgroundColor: "#3b82f6",
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: "#cbd5e1" } } },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } },
        y: { beginAtZero: true, ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } }
      }
    }
  });

  drawAlerts(allEntries, weekEntries, totalHrs, goalHours);
}

// F2 & F4: History Feed
function drawHistory(allEntries) {
  const term = document.getElementById("searchBox").value.trim().toLowerCase();
  const subjFilter = document.getElementById("filterSubject").value;

  const visible = [...allEntries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter(item => {
      const subjectOk = subjFilter === "ALL" || item.subject === subjFilter;
      const textOk =
        item.topic.toLowerCase().includes(term) ||
        item.subject.toLowerCase().includes(term);
      return subjectOk && textOk;
    });

  const container = document.getElementById("historyContainer");
  if (visible.length === 0) {
    container.innerHTML = `<p class="feed-meta">No matching sessions found.</p>`;
    return;
  }

  container.innerHTML = visible
    .map(item => `
      <div class="feed-item">
        <div>
          <div class="feed-top">
            <span class="subj-badge">${escapeText(item.subject)}</span>
            <strong>${escapeText(item.topic)}</strong>
          </div>
          <div class="feed-meta">
            ${escapeText(item.date)} • ${Number(item.minutes)} mins • Confidence ${Number(item.confidence)}/5
          </div>
        </div>
        <div class="item-actions">
          <button type="button" class="btn btn-edit" onclick="beginEdit('${escapeText(item.id)}')">Edit</button>
          <button type="button" class="btn btn-del" onclick="removeEntry('${escapeText(item.id)}')">Delete</button>
        </div>
      </div>
    `)
    .join("");
}

function escapeText(val) {
  return String(val).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

// F3: Edit & Delete
window.beginEdit = function(id) {
  const target = getEntries().find(e => e.id === id);
  if (!target) return;

  document.getElementById("editingId").value = target.id;
  document.getElementById("entryDate").value = target.date;
  document.getElementById("entryTopic").value = target.topic;
  document.getElementById("entryMinutes").value = target.minutes;
  selectSubjectPill(target.subject);
  selectConfidencePill(target.confidence);
  syncDurationChips(target.minutes);

  document.getElementById("formHeading").textContent = "Edit Study Session";
  document.getElementById("saveEntryBtn").textContent = "Update Session";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  document.getElementById("formError").textContent = "";
  document.querySelector(".log-panel").scrollIntoView({ behavior: "smooth" });
};

window.removeEntry = function(id) {
  const remaining = getEntries().filter(e => e.id !== id);
  setEntries(remaining);
  renderAll();
};

function clearFormState() {
  document.getElementById("editingId").value = "";
  document.getElementById("entryTopic").value = "";
  document.getElementById("entryDate").value = daysAgoIso(0);
  document.getElementById("entryMinutes").value = 45;
  selectSubjectPill("Math");
  selectConfidencePill(3);
  syncDurationChips(45);

  document.getElementById("formHeading").textContent = "Quick-Log Study Session";
  document.getElementById("saveEntryBtn").textContent = "+ Log Study Session";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  document.getElementById("formError").textContent = "";
}

function drawCountdown() {
  const saved = localStorage.getItem(EXAM_KEY);
  const input = document.getElementById("examDateInput");
  const badge = document.getElementById("examCountdownText");

  if (!saved) {
    badge.textContent = "No date";
    return;
  }

  input.value = saved;
  const today = new Date(daysAgoIso(0) + "T00:00:00");
  const exam = new Date(saved + "T00:00:00");
  const diff = Math.round((exam - today) / (1000 * 60 * 60 * 24));

  if (diff > 0) badge.textContent = `${diff}d left`;
  else if (diff === 0) badge.textContent = "Today!";
  else badge.textContent = "Passed";
}

function renderAll() {
  const entries = getEntries();
  drawDashboard(entries);
  drawHistory(entries);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("entryDate").value = daysAgoIso(0);
  drawCountdown();
  renderAll();

  // Interactive Subject Pills
  document.querySelectorAll("#subjectPills .choice-pill").forEach(btn => {
    btn.addEventListener("click", () => selectSubjectPill(btn.dataset.subject));
  });

  // Interactive Duration Chips
  document.querySelectorAll("#durationChips .time-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.dataset.mins);
      document.getElementById("entryMinutes").value = mins;
      syncDurationChips(mins);
    });
  });

  document.getElementById("entryMinutes").addEventListener("input", evt => {
    syncDurationChips(Number(evt.target.value));
  });

  // Interactive Confidence Buttons
  document.querySelectorAll("#confidencePills .conf-btn").forEach(btn => {
    btn.addEventListener("click", () => selectConfidencePill(btn.dataset.conf));
  });

  // Built-in Focus Timer
  const timerToggleBtn = document.getElementById("timerToggleBtn");
  const timerDisplay = document.getElementById("timerDisplay");

  timerToggleBtn.addEventListener("click", () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerToggleBtn.textContent = "Resume";
    } else {
      timerToggleBtn.textContent = "Pause";
      timerInterval = setInterval(() => {
        elapsedSeconds += 1;
        const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
        const secs = String(elapsedSeconds % 60).padStart(2, "0");
        timerDisplay.textContent = `${mins}:${secs}`;
      }, 1000);
    }
  });

  document.getElementById("timerUseBtn").addEventListener("click", () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    document.getElementById("entryMinutes").value = mins;
    syncDurationChips(mins);
  });

  // Submit Entry
  document.getElementById("entryForm").addEventListener("submit", evt => {
    evt.preventDefault();
    const editId = document.getElementById("editingId").value;
    const date = document.getElementById("entryDate").value;
    const subject = document.getElementById("entrySubject").value;
    const topic = document.getElementById("entryTopic").value.trim();
    const minutes = Number(document.getElementById("entryMinutes").value);
    const confidence = Number(document.getElementById("entryConfidence").value);

    const err = checkInputs(date, subject, topic, minutes, confidence);
    if (err) {
      document.getElementById("formError").textContent = err;
      return;
    }

    const list = getEntries();
    if (editId) {
      const idx = list.findIndex(item => item.id === editId);
      if (idx !== -1) {
        list[idx] = { id: editId, date, subject, topic, minutes, confidence };
      }
    } else {
      list.push({ id: "entry_" + Date.now(), date, subject, topic, minutes, confidence });
    }

    setEntries(list);
    clearFormState();
    renderAll();
  });

  document.getElementById("cancelEditBtn").addEventListener("click", clearFormState);

  document.getElementById("updateGoalBtn").addEventListener("click", () => {
    const val = parseFloat(document.getElementById("goalHoursInput").value);
    if (Number.isFinite(val) && val >= 1 && val <= 120) {
      localStorage.setItem(GOAL_KEY, String(val));
      renderAll();
    }
  });

  document.getElementById("examDateInput").addEventListener("change", evt => {
    if (evt.target.value) {
      localStorage.setItem(EXAM_KEY, evt.target.value);
      drawCountdown();
    }
  });

  document.getElementById("searchBox").addEventListener("input", () => drawHistory(getEntries()));
  document.getElementById("filterSubject").addEventListener("change", () => drawHistory(getEntries()));

  document.getElementById("loadSampleBtn").addEventListener("click", () => {
    setEntries(createSampleEntries());
    clearFormState();
    renderAll();
  });
});