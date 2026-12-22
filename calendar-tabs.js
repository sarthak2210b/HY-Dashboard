/* Calendar tabs with committee deadlines. Remove its <script> tag in index.html to turn it off. */
(function(){
  const TABS = { all:"All", basic:"Basic", events:"Events", milan:"Milans", marketing:"Marketing", treasurer:"Treasurer" };
  const grid = document.getElementById("cal-grid"), page = document.getElementById("page-calendar");
  let tab = "all", items = [], unsub = null, user = null, error = "";

  const css = document.createElement("style");
  css.textContent = `.caltabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
  .cal-dl{margin-top:4px;padding:3px 5px;font-size:11px;border:1px dashed var(--red);border-radius:6px;overflow-wrap:anywhere}
  .cal-dl.done{text-decoration:line-through;opacity:.55}
  .caldl{margin-top:20px}.caldl form{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
  .caldl input:not([type=checkbox]),.caldl select{padding:9px;border:1px solid var(--line);border-radius:8px;font:13px Inter,sans-serif;max-width:100%}
  .caldl-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:13px}
  .caldl-row span{flex:1}`;
  document.head.appendChild(css);

  const bar = document.createElement("div"); bar.className = "caltabs";
  const panel = document.createElement("div"); panel.className = "card caldl";
  page.querySelector(".cal-header").before(bar);
  grid.after(panel);

  const col = () => db.collection("calendarDeadlines");
  const fail = err => toast("Couldn't save the deadline: " + err.message);
  const canEdit = (t = tab) => t !== "all" && !!currentUser && (isAdmin() || (t === "treasurer" ? isTreasurer() : (currentUser.committees || []).includes(t)));
  const label = i => `${tab === "all" ? TABS[i.tab] + " - " : ""}${i.kind ? i.kind + ": " : ""}${i.task} (${i.eventTitle})`;
  const current = () => items.filter(i => tab === "all" || i.tab === tab);

  function subscribe(){
    if(!currentUser || user === currentUser.email) return;
    if(unsub) unsub();
    user = currentUser.email; items = []; error = "";
    unsub = col().onSnapshot(snap => {
      items = snap.docs.map(d => ({ id:d.id, ...d.data() })).sort((a,b) => a.date.localeCompare(b.date));
      draw();
    }, err => { error = "Couldn't load deadlines: " + err.message; drawPanel(); });
  }

  const monthKey = () => `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2,"0")}`;

  // Adds this tab's deadlines to the calendar the dashboard already drew.
  function drawGrid(){
    grid.querySelectorAll(".cal-dl").forEach(el => el.remove());
    grid.querySelectorAll(".cal-event").forEach(el => {
      el.style.display = tab === "all" || el.querySelector(".cal-event-type")?.textContent.trim().toLowerCase() === "event" ? "" : "none";
    });
    grid.querySelectorAll(".cal-cell:not(.empty)").forEach(cell => {
      const date = `${monthKey()}-${cell.querySelector(".daynum").textContent.trim().padStart(2,"0")}`;
      current().filter(i => i.date === date).forEach(i => {
        const el = document.createElement("div");
        el.className = "cal-dl" + (i.done ? " done" : "");
        el.textContent = label(i);
        cell.appendChild(el);
      });
    });
  }

  function drawPanel(){
    panel.style.display = tab === "basic" ? "none" : "";
    if(tab === "basic") return;
    const edit = canEdit();
    const events = calendarEvents().filter(e => activityTypeLabel(e.activityType).toLowerCase() === "event");
    const list = current().filter(i => i.date.startsWith(monthKey()));
    // Keep what someone is typing when the list refreshes.
    const old = panel.querySelector("form");
    const draft = old && old.dataset.tab === tab ? Object.fromEntries(new FormData(old)) : {};
    panel.innerHTML = `<h2>${tab === "all" ? "All" : TABS[tab]} deadlines this month</h2>
      ${edit ? `<form data-tab="${tab}">
        <select name="eventId" required aria-label="Event"><option value="">Choose event</option>${events.map(e => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join("")}</select>
        ${tab === "marketing" ? `<select name="kind" aria-label="Type"><option>Post</option><option>Story</option><option>Reel</option></select>` : ""}
        <input name="task" required maxlength="150" placeholder="What is due?" aria-label="What is due">
        <input name="date" type="date" required aria-label="Due date">
        <button class="btn" type="submit">Add deadline</button></form>` : ""}
      <p role="status">${esc(error || (list.length ? "" : "No deadlines this month."))}</p>
      ${list.map(i => `<div class="caldl-row"><input type="checkbox" data-done="${i.id}" ${i.done ? "checked" : ""} ${canEdit(i.tab) ? "" : "disabled"} aria-label="Done">
        <span>${esc(i.date)}: ${esc(label(i))}</span>${canEdit(i.tab) ? `<button type="button" class="btn-small" data-del="${i.id}">Delete</button>` : ""}</div>`).join("")}`;
    Object.entries(draft).forEach(([k,v]) => { const f = panel.querySelector(`[name="${k}"]`); if(f) f.value = v; });
  }

  function draw(){
    bar.innerHTML = Object.entries(TABS).map(([id,name]) => `<button type="button" class="ctab ${id === tab ? "active" : ""}" data-tab="${id}">${name}</button>`).join("");
    drawGrid(); drawPanel();
  }

  bar.addEventListener("click", e => { const t = e.target.dataset.tab; if(t){ tab = t; draw(); } });
  panel.addEventListener("submit", e => {
    e.preventDefault();
    const form = e.target, data = Object.fromEntries(new FormData(form));
    const event = calendarEvents().find(x => x.id === data.eventId);
    if(!event) return;
    form.reset();
    col().add({ ...data, tab, eventTitle:event.title, done:false, updatedBy:currentUser.email }).catch(fail);
  });
  panel.addEventListener("change", e => {
    if(e.target.dataset.done) col().doc(e.target.dataset.done).update({ done:e.target.checked, updatedBy:currentUser.email }).catch(fail);
  });
  panel.addEventListener("click", e => {
    if(e.target.dataset.del && confirm("Delete this deadline?")) col().doc(e.target.dataset.del).delete().catch(fail);
  });

  new MutationObserver(() => { subscribe(); draw(); }).observe(grid, { childList:true });
  draw();
})();
