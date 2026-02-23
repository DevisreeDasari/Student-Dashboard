const STORAGE_KEY = "sr_students_v1";
const THEME_KEY = "sr_theme_v1";

const $ = (id) => document.getElementById(id);

const form = $("studentForm");
const editingIdInput = $("editingId");
const formTitle = $("formTitle");
const modePill = $("modePill");
const submitBtn = $("submitBtn");
const resetBtn = $("resetBtn");

const fullNameInput = $("fullName");
const emailInput = $("email");
const phoneInput = $("phone");
const ageInput = $("age");
const courseInput = $("course");
const yearInput = $("year");

const fullNameError = $("fullNameError");
const emailError = $("emailError");
const phoneError = $("phoneError");
const ageError = $("ageError");
const courseError = $("courseError");
const yearError = $("yearError");
const genderError = $("genderError");

const searchInput = $("search");
const clearAllBtn = $("clearAllBtn");

const studentTbody = $("studentTbody");
const studentCards = $("studentCards");
const emptyState = $("emptyState");
const stats = $("stats");

const toast = $("toast");
const themeToggle = $("themeToggle");
const themeLabel = $("themeLabel");

const confirmModal = $("confirmModal");
const confirmDialog = confirmModal ? confirmModal.querySelector(".modal__dialog") : null;
const confirmTitle = $("confirmTitle");
const confirmMessage = $("confirmMessage");
const confirmCancel = $("confirmCancel");
const confirmOk = $("confirmOk");
const confirmClose = $("confirmClose");

function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function loadStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStudents(students) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function getGenderValue() {
  const el = document.querySelector('input[name="gender"]:checked');
  return el ? el.value : "";
}

function setGenderValue(value) {
  const radios = document.querySelectorAll('input[name="gender"]');
  radios.forEach((r) => {
    r.checked = r.value === value;
  });
}

function clearErrors() {
  fullNameError.textContent = "";
  emailError.textContent = "";
  phoneError.textContent = "";
  ageError.textContent = "";
  courseError.textContent = "";
  yearError.textContent = "";
  genderError.textContent = "";
}

function normalizePhone(phone) {
  return String(phone).replace(/\D/g, "");
}

function validate(payload, students, editingId) {
  clearErrors();
  let ok = true;

  const name = payload.fullName.trim();
  if (name.length < 3) {
    fullNameError.textContent = "Name must be at least 3 characters.";
    ok = false;
  }

  const email = payload.email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    emailError.textContent = "Enter a valid email address.";
    ok = false;
  }

  const phone = normalizePhone(payload.phone);
  if (phone.length !== 10) {
    phoneError.textContent = "Phone must be exactly 10 digits.";
    ok = false;
  }

  const age = Number(payload.age);
  if (!Number.isFinite(age) || age < 5 || age > 100) {
    ageError.textContent = "Age must be between 5 and 100.";
    ok = false;
  }

  if (!payload.course) {
    courseError.textContent = "Please select a course.";
    ok = false;
  }

  if (!payload.year) {
    yearError.textContent = "Please select a year.";
    ok = false;
  }

  if (!payload.gender) {
    genderError.textContent = "Please select gender.";
    ok = false;
  }

  if (ok) {
    const emailTaken = students.some((s) => s.email.toLowerCase() === email.toLowerCase() && s.id !== editingId);
    if (emailTaken) {
      emailError.textContent = "This email is already registered.";
      ok = false;
    }

    const phoneTaken = students.some((s) => normalizePhone(s.phone) === phone && s.id !== editingId);
    if (phoneTaken) {
      phoneError.textContent = "This phone is already registered.";
      ok = false;
    }
  }

  return ok;
}

let students = loadStudents();

function computeStats(list) {
  const total = list.length;
  const byCourse = new Map();
  list.forEach((s) => byCourse.set(s.course, (byCourse.get(s.course) || 0) + 1));
  const topCourse = [...byCourse.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    total,
    courses: byCourse.size,
    topCourse: topCourse ? `${topCourse[0]} (${topCourse[1]})` : "—",
  };
}

function setEmptyStateVisibility(list) {
  emptyState.hidden = list.length !== 0;
}

function renderStats(list) {
  const s = computeStats(list);
  stats.innerHTML = "";

  const items = [
    { k: "Total Students", v: String(s.total) },
    { k: "Courses", v: String(s.courses) },
    { k: "Top Course", v: s.topCourse },
  ];

  items.forEach((it) => {
    const el = document.createElement("div");
    el.className = "stat";
    el.innerHTML = `<div class="stat__k">${escapeHtml(it.k)}</div><div class="stat__v">${escapeHtml(it.v)}</div>`;
    stats.appendChild(el);
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function makeRow(student) {
  const tr = document.createElement("tr");
  tr.classList.add("reveal");
  tr.innerHTML = `
    <td>${escapeHtml(student.fullName)}</td>
    <td>${escapeHtml(student.email)}</td>
    <td>${escapeHtml(student.phone)}</td>
    <td>${escapeHtml(student.age)}</td>
    <td>${escapeHtml(student.course)}</td>
    <td>${escapeHtml(student.year)}</td>
    <td>${escapeHtml(student.gender)}</td>
    <td>
      <div class="rowActions">
        <button class="iconBtn iconBtn--primary" type="button" data-action="edit" data-id="${student.id}">Edit</button>
        <button class="iconBtn iconBtn--danger" type="button" data-action="delete" data-id="${student.id}">Delete</button>
      </div>
    </td>
  `;
  return tr;
}

function makeCard(student) {
  const div = document.createElement("div");
  div.className = "cardItem reveal";
  div.innerHTML = `
    <div class="cardTop">
      <div class="cardName">${escapeHtml(student.fullName)}</div>
      <div class="pill">${escapeHtml(student.course)} • Year ${escapeHtml(student.year)}</div>
    </div>
    <div class="cardMeta">
      <div><b>Email:</b> ${escapeHtml(student.email)}</div>
      <div><b>Phone:</b> ${escapeHtml(student.phone)}</div>
      <div><b>Age:</b> ${escapeHtml(student.age)} &nbsp; <b>Gender:</b> ${escapeHtml(student.gender)}</div>
    </div>
    <div class="cardBtns">
      <button class="btn btn--primary" type="button" data-action="edit" data-id="${student.id}">Edit</button>
      <button class="btn btn--danger" type="button" data-action="delete" data-id="${student.id}">Delete</button>
    </div>
  `;
  return div;
}

function renderList(list) {
  studentTbody.innerHTML = "";
  studentCards.innerHTML = "";

  list.forEach((student) => {
    studentTbody.appendChild(makeRow(student));
    studentCards.appendChild(makeCard(student));
  });

  setEmptyStateVisibility(list);
  renderStats(list);
}

function applySearch(list, query) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((s) => {
    const hay = `${s.fullName} ${s.email} ${normalizePhone(s.phone)}`.toLowerCase();
    return hay.includes(q);
  });
}

function setMode(mode) {
  if (mode === "edit") {
    formTitle.textContent = "Edit Student";
    modePill.textContent = "Edit";
    submitBtn.textContent = "Save Changes";
    submitBtn.classList.add("btn--primary");
  } else {
    formTitle.textContent = "Register Student";
    modePill.textContent = "Create";
    submitBtn.textContent = "Add Student";
  }
}

function resetFormUI() {
  editingIdInput.value = "";
  form.reset();
  setGenderValue("");
  clearErrors();
  setMode("create");
}

let toastTimer = null;
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.remove("toast--hide");
  toast.classList.add("toast--show");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("toast--show");
    toast.classList.add("toast--hide");

    const onEnd = () => {
      toast.hidden = true;
      toast.classList.remove("toast--hide");
      toast.removeEventListener("animationend", onEnd);
    };
    toast.addEventListener("animationend", onEnd);
  }, 2400);
}

function populateForm(student) {
  editingIdInput.value = student.id;
  fullNameInput.value = student.fullName;
  emailInput.value = student.email;
  phoneInput.value = student.phone;
  ageInput.value = student.age;
  courseInput.value = student.course;
  yearInput.value = student.year;
  setGenderValue(student.gender);
  clearErrors();
  setMode("edit");
  showToast("Editing mode enabled");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteStudent(id) {
  const target = students.find((s) => s.id === id);
  if (!target) return;

  themedConfirm({
    title: "Delete Student",
    message: `Delete registration for "${target.fullName}"?`,
    okText: "Delete",
    cancelText: "Cancel",
    variant: "danger",
  }).then((ok) => {
    if (!ok) return;

    students = students.filter((s) => s.id !== id);
    saveStudents(students);

    const filtered = applySearch(students, searchInput.value);
    renderList(filtered);

    if (editingIdInput.value === id) resetFormUI();

    showToast("Student deleted");
  });
}

function editStudent(id) {
  const student = students.find((s) => s.id === id);
  if (!student) return;
  populateForm(student);
}

let confirmResolver = null;
function themedConfirm({ title, message, okText, cancelText, variant }) {
  if (!confirmModal || !confirmDialog) return Promise.resolve(confirm(message));

  confirmTitle.textContent = title || "Confirm";
  confirmMessage.textContent = message || "Are you sure?";
  confirmCancel.textContent = cancelText || "Cancel";
  confirmOk.textContent = okText || "OK";

  confirmOk.classList.toggle("btn--danger", variant === "danger");
  confirmOk.classList.toggle("btn--primary", variant === "primary");

  confirmDialog.classList.remove("modal--hide");
  confirmDialog.classList.add("modal--show");

  confirmModal.classList.toggle("modal--danger", variant === "danger");
  confirmModal.setAttribute("aria-hidden", "false");

  const previouslyFocused = document.activeElement;
  confirmOk.focus();

  return new Promise((resolve) => {
    confirmResolver = (value) => {
      confirmResolver = null;

      confirmDialog.classList.remove("modal--show");
      confirmDialog.classList.add("modal--hide");

      const onEnd = () => {
        confirmDialog.classList.remove("modal--hide");
        confirmModal.setAttribute("aria-hidden", "true");
        confirmDialog.removeEventListener("animationend", onEnd);
        if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
        resolve(value);
      };

      confirmDialog.addEventListener("animationend", onEnd);

      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onEnd();
      }
    };
  });
}

function closeConfirm(value) {
  if (typeof confirmResolver === "function") confirmResolver(!!value);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const editingId = editingIdInput.value;
  const payload = {
    fullName: fullNameInput.value,
    email: emailInput.value,
    phone: phoneInput.value,
    age: ageInput.value,
    course: courseInput.value,
    year: yearInput.value,
    gender: getGenderValue(),
  };

  if (!validate(payload, students, editingId)) {
    showToast("Fix validation errors");
    return;
  }

  const clean = {
    id: editingId || uid(),
    fullName: payload.fullName.trim(),
    email: payload.email.trim(),
    phone: normalizePhone(payload.phone),
    age: String(Number(payload.age)),
    course: payload.course,
    year: payload.year,
    gender: payload.gender,
  };

  if (editingId) {
    students = students.map((s) => (s.id === editingId ? clean : s));
    showToast("Changes saved");
  } else {
    students = [clean, ...students];
    showToast("Student added");
  }

  saveStudents(students);

  const filtered = applySearch(students, searchInput.value);
  renderList(filtered);
  resetFormUI();
});

resetBtn.addEventListener("click", () => {
  resetFormUI();
  showToast("Form reset");
});

studentTbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === "edit") editStudent(id);
  if (action === "delete") deleteStudent(id);
});

studentCards.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === "edit") editStudent(id);
  if (action === "delete") deleteStudent(id);
});

searchInput.addEventListener("input", () => {
  const filtered = applySearch(students, searchInput.value);
  renderList(filtered);
});

clearAllBtn.addEventListener("click", () => {
  if (students.length === 0) {
    showToast("Nothing to clear");
    return;
  }

  themedConfirm({
    title: "Clear All Records",
    message: "Clear ALL student records? This cannot be undone.",
    okText: "Clear All",
    cancelText: "Cancel",
    variant: "danger",
  }).then((ok) => {
    if (!ok) return;

    students = [];
    saveStudents(students);
    renderList([]);
    resetFormUI();
    showToast("All records cleared");
  });
});

if (confirmModal) {
  confirmModal.addEventListener("click", (e) => {
    const close = e.target.closest("[data-modal-close=\"true\"]");
    if (close) closeConfirm(false);
  });

  confirmCancel.addEventListener("click", () => closeConfirm(false));
  confirmOk.addEventListener("click", () => closeConfirm(true));
  confirmClose.addEventListener("click", () => closeConfirm(false));

  document.addEventListener("keydown", (e) => {
    if (!confirmModal) return;
    if (confirmModal.getAttribute("aria-hidden") !== "false") return;
    if (e.key === "Escape") closeConfirm(false);
  });
}

function applyTheme(theme) {
  if (theme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
    themeLabel.textContent = "Light";
  } else {
    document.documentElement.removeAttribute("data-theme");
    themeLabel.textContent = "Dark";
  }
  localStorage.setItem(THEME_KEY, theme);
}

themeToggle.addEventListener("click", () => {
  const current = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
});

(function init() {
  const theme = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(theme);

  renderList(applySearch(students, ""));
  setMode("create");
})();
