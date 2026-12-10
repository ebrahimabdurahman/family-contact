/* Family Connect
   Learning/demo project. Data is stored in this browser's localStorage.
   The demo login is not secure authentication and must not protect real private data.
*/
const DEMO_EMAIL = "admin@family.com";
const DEMO_PASSWORD = "family123";
const STORAGE_KEY = "familyConnectDataV2";

const $ = (id) => document.getElementById(id);
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.members) && Array.isArray(saved.events) && Array.isArray(saved.emergency)) return saved;
  } catch (error) {
    console.warn("Could not read saved Family Connect data.", error);
  }
  return { members: [], events: [], emergency: [] };
}
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    showToast("Could not save. Browser storage may be full.");
    return false;
  }
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}
function formatDate(value) {
  if (!value) return "Date not added";
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {day:"numeric",month:"short",year:"numeric"});
}
function initials(name = "") {
  return name.trim().split(/\s+/).slice(0,2).map(part => part[0] || "").join("").toUpperCase() || "?";
}
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// Sign-in is only a front-end demonstration. Do not use this for real accounts.
$("togglePassword").addEventListener("click", () => {
  const input = $("loginPassword");
  input.type = input.type === "password" ? "text" : "password";
  $("togglePassword").textContent = input.type === "password" ? "Show" : "Hide";
});
$("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
    sessionStorage.setItem("familyConnectSignedIn", "yes");
    showApp();
  } else {
    $("loginError").textContent = "Those details do not match the demo account. Please try again.";
  }
});
function showApp() {
  $("loginScreen").classList.add("hidden");
  $("app").classList.remove("hidden");
  renderAll();
}
function signOut() {
  sessionStorage.removeItem("familyConnectSignedIn");
  $("app").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");
  $("loginForm").reset();
  $("loginError").textContent = "";
}
$("logoutButton").addEventListener("click", signOut);
if (sessionStorage.getItem("familyConnectSignedIn") === "yes") showApp();

// Navigation
function navigate(viewName) {
  document.querySelectorAll(".view").forEach(view => view.classList.add("hidden"));
  const target = $(`view-${viewName}`);
  if (target) target.classList.remove("hidden");
  document.querySelectorAll(".nav-link[data-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
}
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.go)));

// Dialog helpers
function openDialog(id) { $(id).showModal(); }
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => $(button.dataset.close).close()));
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

// Member management
function resetMemberForm() {
  $("memberForm").reset();
  $("memberId").value = "";
  $("memberDialogTitle").textContent = "Add family member";
}
function openMemberForm(member = null) {
  resetMemberForm();
  if (member) {
    $("memberDialogTitle").textContent = "Edit family member";
    $("memberId").value = member.id;
    $("memberName").value = member.name || "";
    $("memberRelation").value = member.relationship || "";
    $("memberBirthday").value = member.birthday || "";
    $("memberPhone").value = member.phone || "";
    $("memberEmail").value = member.email || "";
    $("memberAddress").value = member.address || "";
    $("memberNotes").value = member.notes || "";
  }
  openDialog("memberDialog");
}
$("addMemberButton").addEventListener("click", () => openMemberForm());
$("quickAddMember").addEventListener("click", () => openMemberForm());

$("memberForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("memberId").value;
  const member = {
    id: id || makeId(),
    name: $("memberName").value.trim(),
    relationship: $("memberRelation").value,
    birthday: $("memberBirthday").value,
    phone: $("memberPhone").value.trim(),
    email: $("memberEmail").value.trim(),
    address: $("memberAddress").value.trim(),
    notes: $("memberNotes").value.trim()
  };
  if (!member.name || !member.relationship) return;
  const index = data.members.findIndex(item => item.id === id);
  if (index >= 0) data.members[index] = member;
  else data.members.push(member);
  saveData();
  $("memberDialog").close();
  renderAll();
  showToast(index >= 0 ? "Family member updated." : "Family member added.");
});

function deleteMember(id) {
  const member = data.members.find(item => item.id === id);
  if (!member || !confirm(`Delete ${member.name} from your family list?`)) return;
  data.members = data.members.filter(item => item.id !== id);
  saveData(); renderAll(); showToast("Family member deleted.");
}
function renderMembers() {
  const query = $("memberSearch").value.trim().toLowerCase();
  const relation = $("relationshipFilter").value;
  const filtered = data.members.filter(member => {
    const text = [member.name,member.relationship,member.phone,member.email,member.address].join(" ").toLowerCase();
    return text.includes(query) && (!relation || member.relationship === relation);
  });
  $("memberGrid").innerHTML = filtered.length ? filtered.map(member => `
    <article class="member-card">
      <div class="member-top"><div class="member-avatar">${escapeHTML(initials(member.name))}</div><div><h3>${escapeHTML(member.name)}</h3><span class="pill">${escapeHTML(member.relationship)}</span></div></div>
      <p class="member-detail">☎ ${escapeHTML(member.phone || "Phone not added")}</p>
      <p class="member-detail">✉ ${escapeHTML(member.email || "Email not added")}</p>
      <p class="member-detail">🎂 ${escapeHTML(formatDate(member.birthday))}</p>
      ${member.address ? `<p class="member-detail">⌖ ${escapeHTML(member.address)}</p>` : ""}
      ${member.notes ? `<p class="member-detail">${escapeHTML(member.notes)}</p>` : ""}
      <div class="member-actions"><button class="small-button" data-edit-member="${escapeHTML(member.id)}">Edit</button><button class="small-button danger" data-delete-member="${escapeHTML(member.id)}">Delete</button></div>
    </article>`).join("") : `<div class="empty-state">${data.members.length ? "No members match your search." : "No family members yet. Add your first member to get started."}</div>`;
  $("memberGrid").querySelectorAll("[data-edit-member]").forEach(button => button.addEventListener("click", () => {
    const member = data.members.find(item => item.id === button.dataset.editMember);
    if (member) openMemberForm(member);
  }));
  $("memberGrid").querySelectorAll("[data-delete-member]").forEach(button => button.addEventListener("click", () => deleteMember(button.dataset.deleteMember)));
}
$("memberSearch").addEventListener("input", renderMembers);
$("relationshipFilter").addEventListener("change", renderMembers);

// Birthday calculations
function daysUntilBirthday(dateString) {
  if (!dateString) return null;
  const [, month, day] = dateString.split("-").map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day);
  return Math.round((next - today) / 86400000);
}
function renderBirthdays() {
  const birthdays = data.members.filter(m => m.birthday).map(m => ({...m, days:daysUntilBirthday(m.birthday)})).sort((a,b) => a.days - b.days).slice(0,5);
  $("statBirthdays").textContent = data.members.filter(m => m.birthday && Number(m.birthday.slice(5,7)) === new Date().getMonth()+1).length;
  $("birthdayList").innerHTML = birthdays.length ? birthdays.map(m => `
    <div class="list-row"><div class="list-avatar">🎂</div><div class="list-main"><strong>${escapeHTML(m.name)}</strong><small>${escapeHTML(m.relationship)} · ${formatDate(m.birthday)}</small></div><span class="list-date">${m.days === 0 ? "Today!" : m.days === 1 ? "Tomorrow" : `In ${m.days} days`}</span></div>`).join("") : `<div class="empty-state">Add birthdays to your family members to see them here.</div>`;
}

// Event management
function resetEventForm() { $("eventForm").reset(); $("eventId").value = ""; $("eventDialogTitle").textContent = "Add family event"; }
$("addEventButton").addEventListener("click", () => { resetEventForm(); openDialog("eventDialog"); });
$("eventForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("eventId").value;
  const item = {id:id || makeId(), title:$("eventTitle").value.trim(), date:$("eventDate").value, location:$("eventLocation").value.trim(), notes:$("eventNotes").value.trim()};
  const index = data.events.findIndex(eventItem => eventItem.id === id);
  if (index >= 0) data.events[index] = item; else data.events.push(item);
  saveData(); $("eventDialog").close(); renderAll(); showToast(index >= 0 ? "Event updated." : "Event added.");
});
function editEvent(id) {
  const item = data.events.find(eventItem => eventItem.id === id);
  if (!item) return;
  resetEventForm();
  $("eventDialogTitle").textContent = "Edit family event";
  $("eventId").value = item.id; $("eventTitle").value = item.title; $("eventDate").value = item.date;
  $("eventLocation").value = item.location || ""; $("eventNotes").value = item.notes || "";
  openDialog("eventDialog");
}
function deleteEvent(id) {
  const item = data.events.find(eventItem => eventItem.id === id);
  if (!item || !confirm(`Delete the event "${item.title}"?`)) return;
  data.events = data.events.filter(eventItem => eventItem.id !== id);
  saveData(); renderAll(); showToast("Event deleted.");
}
function renderEvents() {
  const upcoming = [...data.events].filter(item => item.date >= todayISO()).sort((a,b) => a.date.localeCompare(b.date));
  $("statEvents").textContent = upcoming.length;
  const sorted = [...data.events].sort((a,b) => a.date.localeCompare(b.date));
  $("eventList").innerHTML = sorted.length ? sorted.map(item => {
    const date = item.date ? new Date(`${item.date}T12:00:00`) : null;
    return `<article class="event-card"><div class="event-date"><strong>${date ? date.getDate() : "—"}</strong><span>${date ? date.toLocaleDateString(undefined,{month:"short"}) : "No date"}</span></div><div class="event-info"><h3>${escapeHTML(item.title)}</h3><p>▦ ${escapeHTML(formatDate(item.date))}${item.location ? ` · ⌖ ${escapeHTML(item.location)}` : ""}</p>${item.notes ? `<p>${escapeHTML(item.notes)}</p>` : ""}</div><div class="card-actions"><button class="small-button" data-edit-event="${escapeHTML(item.id)}">Edit</button><button class="small-button danger" data-delete-event="${escapeHTML(item.id)}">Delete</button></div></article>`;
  }).join("") : `<div class="empty-state">No events yet. Add a birthday celebration, dinner or family gathering.</div>`;
  $("eventList").querySelectorAll("[data-edit-event]").forEach(button => button.addEventListener("click", () => editEvent(button.dataset.editEvent)));
  $("eventList").querySelectorAll("[data-delete-event]").forEach(button => button.addEventListener("click", () => deleteEvent(button.dataset.deleteEvent)));
  $("upcomingEventList").innerHTML = upcoming.slice(0,4).map(item => `<div class="list-row"><div class="list-avatar">▦</div><div class="list-main"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.location || "Family event")}</small></div><span class="list-date">${escapeHTML(formatDate(item.date))}</span></div>`).join("") || `<div class="empty-state">No upcoming events planned.</div>`;
}

// Emergency contacts
function resetEmergencyForm() { $("emergencyForm").reset(); $("emergencyId").value = ""; }
$("addEmergencyButton").addEventListener("click", () => { resetEmergencyForm(); openDialog("emergencyDialog"); });
$("emergencyForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("emergencyId").value;
  const item = {id:id || makeId(), name:$("emergencyName").value.trim(), role:$("emergencyRole").value.trim(), phone:$("emergencyPhone").value.trim(), notes:$("emergencyNotes").value.trim()};
  const index = data.emergency.findIndex(contact => contact.id === id);
  if (index >= 0) data.emergency[index] = item; else data.emergency.push(item);
  saveData(); $("emergencyDialog").close(); renderAll(); showToast("Emergency contact saved.");
});
function editEmergency(id) {
  const item = data.emergency.find(contact => contact.id === id);
  if (!item) return;
  resetEmergencyForm(); $("emergencyId").value = item.id; $("emergencyName").value = item.name;
  $("emergencyRole").value = item.role || ""; $("emergencyPhone").value = item.phone; $("emergencyNotes").value = item.notes || "";
  openDialog("emergencyDialog");
}
function deleteEmergency(id) {
  const item = data.emergency.find(contact => contact.id === id);
  if (!item || !confirm(`Delete ${item.name}?`)) return;
  data.emergency = data.emergency.filter(contact => contact.id !== id);
  saveData(); renderAll(); showToast("Emergency contact deleted.");
}
function renderEmergency() {
  $("statEmergency").textContent = data.emergency.length;
  $("emergencyList").innerHTML = data.emergency.length ? data.emergency.map(item => `
    <article class="emergency-card"><span class="pill">${escapeHTML(item.role || "Important contact")}</span><h3>${escapeHTML(item.name)}</h3><p class="phone">${escapeHTML(item.phone)}</p><a class="call-link" href="tel:${escapeHTML(item.phone.replace(/[^\d+]/g,""))}">Call contact ↗</a>${item.notes ? `<p class="member-detail">${escapeHTML(item.notes)}</p>` : ""}<div class="card-actions"><button class="small-button" data-edit-emergency="${escapeHTML(item.id)}">Edit</button><button class="small-button danger" data-delete-emergency="${escapeHTML(item.id)}">Delete</button></div></article>`).join("") : `<div class="empty-state">No emergency contacts saved. Add a trusted person or important service number.</div>`;
  $("emergencyList").querySelectorAll("[data-edit-emergency]").forEach(button => button.addEventListener("click", () => editEmergency(button.dataset.editEmergency)));
  $("emergencyList").querySelectorAll("[data-delete-emergency]").forEach(button => button.addEventListener("click", () => deleteEmergency(button.dataset.deleteEmergency)));
}

function renderAll() {
  $("statMembers").textContent = data.members.length;
  renderMembers(); renderBirthdays(); renderEvents(); renderEmergency();
}

// Export and import a JSON backup
$("exportButton").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = `family-connect-backup-${todayISO()}.json`;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  showToast("Backup downloaded.");
});
$("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!imported || !Array.isArray(imported.members) || !Array.isArray(imported.events) || !Array.isArray(imported.emergency)) throw new Error("Invalid backup format");
    if (!confirm("Import this backup and replace the data currently saved in this browser?")) return;
    data = {
      members: imported.members,
      events: imported.events,
      emergency: imported.emergency
    };
    saveData(); renderAll(); showToast("Backup imported.");
  } catch (error) {
    alert("That file could not be imported. Please choose a Family Connect JSON backup.");
  } finally {
    event.target.value = "";
  }
});
