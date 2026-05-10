const STORAGE_KEY = "competenceLogbookState";

const seedState = {
  users: [
    {
      id: "u-admin",
      name: "Dr. Supervisor",
      email: "supervisor@logbook.test",
      password: "admin123",
      role: "admin",
      department: "Operations",
      title: "Training Supervisor",
      employeeId: "ADM-001",
    },
    {
      id: "u-student",
      name: "Temi Student",
      email: "student@logbook.test",
      password: "user123",
      role: "user",
      department: "Engineering",
      title: "Graduate Intern",
      employeeId: "EMP-1042",
    },
  ],
  logs: [
    {
      id: "log-1",
      userId: "u-student",
      title: "Designed login page",
      description: "Built a responsive login and signup flow with clear validation states.",
      date: "2026-04-20",
      skills: ["HTML", "CSS", "UI Design"],
      duration: "3 hours",
      evidenceName: "login-screen.png",
      competency: "Technical Delivery",
      status: "approved",
      createdAt: "2026-04-20T10:00:00.000Z",
    },
    {
      id: "log-2",
      userId: "u-student",
      title: "Documented workplace communication",
      description: "Prepared a short report after observing supervisor-client communication.",
      date: "2026-04-23",
      skills: ["Communication", "Documentation"],
      duration: "1 hour",
      evidenceName: "",
      competency: "Communication",
      status: "pending",
      createdAt: "2026-04-23T10:00:00.000Z",
    },
  ],
  reviews: [
    {
      id: "rev-1",
      logId: "log-1",
      adminId: "u-admin",
      comment: "Good structure and suitable evidence. Keep adding short notes on decisions made.",
      decision: "approved",
      rating: 4,
      createdAt: "2026-04-21T10:00:00.000Z",
    },
  ],
  auditTrail: [
    {
      id: "audit-1",
      actorId: "u-admin",
      action: "Approved competence log",
      detail: "Designed login page was approved with a 4/5 rating.",
      createdAt: "2026-04-21T10:00:00.000Z",
    },
  ],
  currentUserId: null,
};

let state = normalizeState(loadState());
let activeView = "overview";
let reportUserId = null;

const authView = document.querySelector("#authView");
const dashboardView = document.querySelector("#dashboardView");
const loginForm = document.querySelector("#loginForm");
const signupForm = document.querySelector("#signupForm");
const toast = document.querySelector("#toast");
const logDialog = document.querySelector("#logDialog");
const reviewDialog = document.querySelector("#reviewDialog");
const logForm = document.querySelector("#logForm");
const reviewForm = document.querySelector("#reviewForm");

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(seedState);

  try {
    return JSON.parse(saved);
  } catch {
    return structuredClone(seedState);
  }
}

function normalizeState(rawState) {
  const normalized = {
    ...structuredClone(seedState),
    ...rawState,
    users: rawState.users || seedState.users,
    logs: rawState.logs || seedState.logs,
    reviews: rawState.reviews || seedState.reviews,
    auditTrail: rawState.auditTrail || [],
  };

  normalized.users = normalized.users.map((user, index) => ({
    department: user.role === "admin" ? "Operations" : "Engineering",
    title: user.role === "admin" ? "Training Supervisor" : "Employee / Intern",
    employeeId: `${user.role === "admin" ? "ADM" : "EMP"}-${String(index + 1).padStart(4, "0")}`,
    ...user,
  }));

  normalized.logs = normalized.logs.map((log) => ({
    competency: inferCompetency(log.skills || []),
    ...log,
  }));

  return normalized;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function currentUser() {
  return state.users.find((user) => user.id === state.currentUserId) || null;
}

function isAdmin() {
  return currentUser()?.role === "admin";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.setTimeout(() => toast.classList.add("hidden"), 2600);
}

function addAudit(action, detail, actorId = state.currentUserId) {
  state.auditTrail.unshift({
    id: uid("audit"),
    actorId,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
}

function inferCompetency(skills) {
  const joined = skills.join(" ").toLowerCase();
  if (joined.includes("communication") || joined.includes("documentation")) return "Communication";
  if (joined.includes("safety") || joined.includes("compliance")) return "Compliance & Safety";
  if (joined.includes("leadership") || joined.includes("management")) return "Leadership";
  if (joined.includes("problem") || joined.includes("analysis")) return "Problem Solving";
  return "Technical Delivery";
}

function setAuthTab(tab) {
  document.querySelectorAll("[data-auth-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authTab === tab);
  });
  loginForm.classList.toggle("hidden", tab !== "login");
  signupForm.classList.toggle("hidden", tab !== "signup");
}

function renderApp() {
  const user = currentUser();
  authView.classList.toggle("hidden", Boolean(user));
  dashboardView.classList.toggle("hidden", !user);

  if (!user) return;

  document.querySelector("#currentUserName").textContent = user.name;
  document.querySelector("#currentUserRole").textContent =
    user.role === "admin" ? `${user.title} | ${user.department}` : `${user.title} | ${user.department}`;

  document.querySelectorAll("[data-admin-only]").forEach((element) => {
    element.classList.toggle("hidden", !isAdmin());
  });
  document.querySelectorAll("[data-user-only]").forEach((element) => {
    element.classList.toggle("hidden", isAdmin());
  });

  if (!isAdmin() && ["users", "audit"].includes(activeView)) activeView = "overview";

  renderNavigation();
  renderOverview();
  renderLogs();
  renderCompetencies();
  renderReports();
  renderAudit();
  renderUsers();
}

function renderNavigation() {
  const titles = {
    overview: "Overview",
    logs: isAdmin() ? "Review logs" : "Log entries",
    competencies: "Competencies",
    reports: "Reports",
    audit: "Audit trail",
    users: "User management",
  };

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === activeView);
  });
  document.querySelectorAll(".panel-view").forEach((panel) => panel.classList.add("hidden"));
  document.querySelector(`#${activeView}Panel`).classList.remove("hidden");
  document.querySelector("#pageTitle").textContent = titles[activeView];
  document.querySelector("#pageEyebrow").textContent = isAdmin() ? "Enterprise supervisor console" : "Employee competence portal";
}

function visibleLogs() {
  const user = currentUser();
  return isAdmin() ? state.logs : state.logs.filter((log) => log.userId === user.id);
}

function renderOverview() {
  const logs = visibleLogs();
  const pending = logs.filter((log) => log.status === "pending").length;
  const approved = logs.filter((log) => log.status === "approved").length;
  const rejected = logs.filter((log) => log.status === "rejected").length;
  const usersCount = state.users.filter((user) => user.role === "user").length;
  const complianceRate = logs.length ? Math.round((approved / logs.length) * 100) : 0;
  const averageRating = averageReviewRating(logs);

  const metrics = isAdmin()
    ? [
        ["Logs awaiting review", pending],
        ["Total submissions", logs.length],
        ["Compliance rate", `${complianceRate}%`],
        ["Employees", usersCount],
      ]
    : [
        ["Total logs", logs.length],
        ["Approved", approved],
        ["Competency coverage", competencyCoverage(logs)],
        ["Avg. rating", averageRating || "N/A"],
      ];

  document.querySelector("#metricGrid").innerHTML = metrics
    .map(([label, value]) => `<article class="metric"><span class="muted">${label}</span><strong>${value}</strong></article>`)
    .join("");

  const recent = [...logs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  document.querySelector("#recentActivity").innerHTML = recent.length
    ? recent.map((log) => logSummaryHtml(log)).join("")
    : `<div class="empty-state">No activity yet.</div>`;

  document.querySelector("#signalsList").innerHTML = operationalSignals(logs, { pending, approved, rejected, complianceRate, averageRating })
    .map((signal) => `<div class="signal-item"><strong>${escapeHtml(signal.label)}</strong><span>${escapeHtml(signal.value)}</span></div>`)
    .join("");
}

function renderLogs() {
  const search = document.querySelector("#searchInput").value.trim().toLowerCase();
  const status = document.querySelector("#statusFilter").value;
  let logs = visibleLogs();

  if (status !== "all") logs = logs.filter((log) => log.status === status);
  if (search) {
    logs = logs.filter((log) => {
      const user = userById(log.userId);
      return [log.title, log.description, log.skills.join(" "), user?.name || ""].join(" ").toLowerCase().includes(search);
    });
  }

  logs = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));
  document.querySelector("#logsList").innerHTML = logs.length
    ? logs.map((log) => logCardHtml(log)).join("")
    : `<div class="empty-state">No logs match this view.</div>`;
}

function renderReports() {
  const select = document.querySelector("#reportUserSelect");
  const students = state.users.filter((user) => user.role === "user");

  if (isAdmin()) {
    const selectedValue = reportUserId || select.value || students[0]?.id || "";
    select.innerHTML = students.map((user) => `<option value="${user.id}">${escapeHtml(user.name)}</option>`).join("");
    select.value = students.some((user) => user.id === selectedValue) ? selectedValue : students[0]?.id || "";
    reportUserId = select.value;
  }

  const targetUserId = isAdmin() ? reportUserId || students[0]?.id : currentUser().id;
  const targetUser = userById(targetUserId);
  const logs = state.logs.filter((log) => log.userId === targetUserId).sort((a, b) => new Date(a.date) - new Date(b.date));
  const skills = countSkills(logs);
  const approved = logs.filter((log) => log.status === "approved").length;
  const rejected = logs.filter((log) => log.status === "rejected").length;
  const pending = logs.filter((log) => log.status === "pending").length;

  if (!targetUser) {
    document.querySelector("#reportOutput").innerHTML = `<div class="empty-state">No student selected.</div>`;
    return;
  }

  document.querySelector("#reportOutput").innerHTML = `
    <div>
      <h3>${escapeHtml(targetUser.name)}</h3>
      <p class="muted">${escapeHtml(targetUser.email)}</p>
      <p><strong>Total logs:</strong> ${logs.length} | <strong>Approved:</strong> ${approved} | <strong>Rejected:</strong> ${rejected} | <strong>Pending:</strong> ${pending}</p>
      <p><strong>Skills:</strong> ${skills.length ? skills.map(([skill]) => escapeHtml(skill)).join(", ") : "No skills recorded"}</p>
    </div>
    <table class="report-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Activity</th>
          <th>Competency</th>
          <th>Skills</th>
          <th>Status</th>
          <th>Review</th>
        </tr>
      </thead>
      <tbody>
        ${logs
          .map((log) => {
            const review = reviewForLog(log.id);
            return `
              <tr>
                <td>${formatDate(log.date)}</td>
                <td><strong>${escapeHtml(log.title)}</strong><br>${escapeHtml(log.description)}</td>
                <td>${escapeHtml(log.competency)}</td>
                <td>${log.skills.map(escapeHtml).join(", ")}</td>
                <td>${statusBadge(log.status)}</td>
                <td>${review ? `Rating: ${review.rating}/5<br>${escapeHtml(review.comment)}` : "Awaiting review"}</td>
              </tr>
            `;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function renderCompetencies() {
  const logs = visibleLogs();
  const domains = ["Technical Delivery", "Communication", "Compliance & Safety", "Leadership", "Problem Solving"];

  document.querySelector("#competencyMatrix").innerHTML = domains
    .map((domain) => {
      const domainLogs = logs.filter((log) => log.competency === domain);
      const approved = domainLogs.filter((log) => log.status === "approved").length;
      const pending = domainLogs.filter((log) => log.status === "pending").length;
      const rejected = domainLogs.filter((log) => log.status === "rejected").length;
      const latest = [...domainLogs].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
      const rating = averageReviewRating(domainLogs);

      return `
        <article class="matrix-card">
          <div class="matrix-card-header">
            <h3>${escapeHtml(domain)}</h3>
            ${approved ? `<span class="badge approved">covered</span>` : `<span class="badge pending">gap</span>`}
          </div>
          <div class="matrix-stats">
            <span>${domainLogs.length} logs</span>
            <span>${approved} approved</span>
            <span>${pending} pending</span>
            <span>${rejected} rejected</span>
          </div>
          <p class="muted">${latest ? `Latest evidence: ${escapeHtml(latest.title)} (${formatDate(latest.date)})` : "No evidence submitted for this competency yet."}</p>
          <strong>${rating ? `Average rating ${rating}/5` : "No supervisor rating yet"}</strong>
        </article>
      `;
    })
    .join("");
}

function renderAudit() {
  const auditItems = state.auditTrail.slice(0, 40);
  document.querySelector("#auditList").innerHTML = auditItems.length
    ? auditItems
        .map((item) => {
          const actor = userById(item.actorId);
          return `
            <article class="audit-item">
              <div>
                <strong>${escapeHtml(item.action)}</strong>
                <p>${escapeHtml(item.detail)}</p>
              </div>
              <span>${escapeHtml(actor?.name || "System")} | ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</span>
            </article>
          `;
        })
        .join("")
    : `<div class="empty-state">No audit events yet.</div>`;
}

function renderUsers() {
  const students = state.users.filter((user) => user.role === "user");
  document.querySelector("#usersList").innerHTML = students.length
    ? students
        .map((user) => {
          const logs = state.logs.filter((log) => log.userId === user.id);
          const approved = logs.filter((log) => log.status === "approved").length;
          return `
            <div class="user-row">
              <div>
                <strong>${escapeHtml(user.name)}</strong>
                <p class="muted">${escapeHtml(user.email)} | ${escapeHtml(user.department)} | ${escapeHtml(user.employeeId)}</p>
              </div>
              <span>${logs.length} logs | ${approved} approved</span>
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state">No students registered yet.</div>`;
}

function logSummaryHtml(log) {
  const user = userById(log.userId);
  return `
    <article class="log-card">
      <div class="log-card-header">
        <div>
          <h3 class="log-title">${escapeHtml(log.title)}</h3>
          <span class="muted">${formatDate(log.date)} | ${escapeHtml(log.competency)}${isAdmin() ? ` | ${escapeHtml(user?.name || "Unknown user")}` : ""}</span>
        </div>
        ${statusBadge(log.status)}
      </div>
    </article>
  `;
}

function logCardHtml(log) {
  const user = userById(log.userId);
  const review = reviewForLog(log.id);
  return `
    <article class="log-card">
      <div class="log-card-header">
        <div>
          <h3 class="log-title">${escapeHtml(log.title)}</h3>
          <span class="muted">${formatDate(log.date)} | ${escapeHtml(log.competency)}${isAdmin() ? ` | ${escapeHtml(user?.name || "Unknown user")} | ${escapeHtml(user?.department || "No department")}` : ""}</span>
        </div>
        ${statusBadge(log.status)}
      </div>
      <p>${escapeHtml(log.description)}</p>
      <div class="muted">
        <strong>Skills:</strong> ${log.skills.map(escapeHtml).join(", ")}
        ${log.duration ? ` | <strong>Duration:</strong> ${escapeHtml(log.duration)}` : ""}
        ${log.evidenceName ? ` | <strong>Evidence:</strong> ${escapeHtml(log.evidenceName)}` : ""}
      </div>
      ${review ? `<div class="review-box"><strong>Supervisor feedback:</strong> ${escapeHtml(review.comment)}<br><strong>Rating:</strong> ${review.rating}/5</div>` : ""}
      ${
        isAdmin()
          ? `<div class="log-card-footer"><button class="primary-button" type="button" data-review-log="${log.id}">${log.status === "pending" ? "Review" : "Update review"}</button></div>`
          : ""
      }
    </article>
  `;
}

function statusBadge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function countSkills(logs) {
  const counts = new Map();
  logs.forEach((log) => {
    log.skills.forEach((skill) => counts.set(skill, (counts.get(skill) || 0) + 1));
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function competencyCoverage(logs) {
  const covered = new Set(logs.filter((log) => log.status === "approved").map((log) => log.competency));
  return `${covered.size}/5`;
}

function averageReviewRating(logs) {
  const logIds = new Set(logs.map((log) => log.id));
  const ratings = state.reviews.filter((review) => logIds.has(review.logId)).map((review) => review.rating);
  if (!ratings.length) return null;
  return (ratings.reduce((total, rating) => total + rating, 0) / ratings.length).toFixed(1);
}

function operationalSignals(logs, stats) {
  const skills = countSkills(logs).slice(0, 3);
  const topSkills = skills.length ? skills.map(([skill]) => skill).join(", ") : "No skills logged";
  const oldestPending = logs
    .filter((log) => log.status === "pending")
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))[0];

  return [
    { label: "Approval compliance", value: `${stats.complianceRate}% approved` },
    { label: "Review queue", value: `${stats.pending} pending, ${stats.rejected} rejected` },
    { label: "Top skills", value: topSkills },
    { label: "Oldest pending item", value: oldestPending ? `${oldestPending.title} (${formatDate(oldestPending.date)})` : "No pending logs" },
    { label: "Average rating", value: stats.averageRating ? `${stats.averageRating}/5` : "No ratings yet" },
  ];
}

function userById(id) {
  return state.users.find((user) => user.id === id);
}

function reviewForLog(logId) {
  return state.reviews.find((review) => review.logId === logId);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(`${value}T00:00:00`));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseSkills(value) {
  return value
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

document.querySelectorAll("[data-auth-tab]").forEach((button) => {
  button.addEventListener("click", () => setAuthTab(button.dataset.authTab));
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  const email = String(formData.get("email")).trim().toLowerCase();
  const password = String(formData.get("password"));
  const user = state.users.find((account) => account.email.toLowerCase() === email && account.password === password);

  if (!user) {
    showToast("Invalid email or password.");
    return;
  }

  state.currentUserId = user.id;
  saveState();
  renderApp();
});

signupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(signupForm);
  const email = String(formData.get("email")).trim().toLowerCase();

  if (state.users.some((user) => user.email.toLowerCase() === email)) {
    showToast("An account already exists with this email.");
    return;
  }

  const user = {
    id: uid("user"),
    name: String(formData.get("name")).trim(),
    email,
    password: String(formData.get("password")),
    role: String(formData.get("role")),
    department: String(formData.get("department")),
    title: String(formData.get("role")) === "admin" ? "Training Supervisor" : "Employee / Intern",
    employeeId: `${String(formData.get("role")) === "admin" ? "ADM" : "EMP"}-${String(state.users.length + 1).padStart(4, "0")}`,
  };

  state.users.push(user);
  state.currentUserId = user.id;
  addAudit("Created user account", `${user.name} joined ${user.department} as ${user.role}.`, user.id);
  signupForm.reset();
  saveState();
  renderApp();
});

document.querySelector("#resetPasswordButton").addEventListener("click", () => {
  const email = loginForm.email.value.trim().toLowerCase();
  const user = state.users.find((account) => account.email.toLowerCase() === email);

  if (!email) {
    showToast("Enter your email first.");
    return;
  }

  if (!user) {
    showToast("No account found for that email.");
    return;
  }

  user.password = user.role === "admin" ? "admin123" : "user123";
  saveState();
  showToast(`Password reset to ${user.password}`);
});

document.querySelector("#logoutButton").addEventListener("click", () => {
  state.currentUserId = null;
  saveState();
  renderApp();
});

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    activeView = button.dataset.view;
    renderApp();
  });
});

document.querySelector("#newLogButton").addEventListener("click", () => {
  logForm.reset();
  logForm.date.value = new Date().toISOString().slice(0, 10);
  logDialog.showModal();
});

document.querySelector("#closeLogDialog").addEventListener("click", () => logDialog.close());
document.querySelector("#closeReviewDialog").addEventListener("click", () => reviewDialog.close());

logForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(logForm);
  const evidence = formData.get("evidence");
  const log = {
    id: uid("log"),
    userId: currentUser().id,
    title: String(formData.get("title")).trim(),
    description: String(formData.get("description")).trim(),
    date: String(formData.get("date")),
    skills: parseSkills(String(formData.get("skills"))),
    duration: String(formData.get("duration")).trim(),
    evidenceName: evidence?.name || "",
    competency: String(formData.get("competency")),
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  state.logs.push(log);
  addAudit("Submitted competence log", `${currentUser().name} submitted ${log.title} under ${log.competency}.`);
  saveState();
  logDialog.close();
  activeView = "logs";
  renderApp();
  showToast("Log submitted for review.");
});

document.querySelector("#logsList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-review-log]");
  if (!button) return;

  const log = state.logs.find((entry) => entry.id === button.dataset.reviewLog);
  const review = reviewForLog(log.id);
  reviewForm.logId.value = log.id;
  reviewForm.decision.value = review?.decision || "approved";
  reviewForm.rating.value = String(review?.rating || 5);
  reviewForm.comment.value = review?.comment || "";
  reviewDialog.showModal();
});

reviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(reviewForm);
  const logId = String(formData.get("logId"));
  const log = state.logs.find((entry) => entry.id === logId);
  const decision = String(formData.get("decision"));
  const existingReview = reviewForLog(logId);

  log.status = decision;

  const review = {
    id: existingReview?.id || uid("review"),
    logId,
    adminId: currentUser().id,
    comment: String(formData.get("comment")).trim(),
    decision,
    rating: Number(formData.get("rating")),
    createdAt: new Date().toISOString(),
  };

  if (existingReview) {
    Object.assign(existingReview, review);
  } else {
    state.reviews.push(review);
  }

  addAudit(
    decision === "approved" ? "Approved competence log" : "Rejected competence log",
    `${currentUser().name} ${decision} "${log.title}" with a ${review.rating}/5 rating.`
  );
  saveState();
  reviewDialog.close();
  renderApp();
  showToast("Review saved.");
});

document.querySelector("#searchInput").addEventListener("input", renderLogs);
document.querySelector("#statusFilter").addEventListener("change", renderLogs);
document.querySelector("#reportUserSelect").addEventListener("change", (event) => {
  reportUserId = event.target.value;
  renderReports();
});

document.querySelector("#printReportButton").addEventListener("click", () => {
  activeView = "reports";
  renderApp();
  window.print();
});

document.querySelector("#seedButton").addEventListener("click", () => {
  const currentUserId = state.currentUserId;
  state = normalizeState(structuredClone(seedState));
  state.currentUserId = currentUserId && state.users.some((user) => user.id === currentUserId) ? currentUserId : "u-admin";
  reportUserId = null;
  saveState();
  renderApp();
  showToast("Sample data loaded.");
});

renderApp();
