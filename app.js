/* 1111 Concierge shift checklist. Plain JS, no build step.
   All data (shift progress, notes, pinned alerts, guests) is saved in this browser's localStorage only.
   Procedures only: no personal details, passwords or codes. */
(function () {
  "use strict";

  // ---------- Content ----------
  var SHIFTS = [
    { id: "morning", label: "Morning", hours: "7am–3pm" },
    { id: "evening", label: "Evening", hours: "3pm–11pm" },
    { id: "double", label: "Double", hours: "7am–11pm" },
    { id: "overnight", label: "Double (overnight)", hours: "3pm–7am" },
  ];
  var PHASES = ["Start of shift", "During shift", "After dark", "End of shift"];
  var DARK_FROM = 16 * 60 + 45; // about 4:45pm in December
  var MORNING = 7 * 60;

  var PATROL_ROUTE = [
    "Start in P1. Go to Stairwell 4, which is to the right as you exit the elevator lobby.",
    "Go through the rest of P1 until you see another elevator. The banks with 4 elevators always lead to the apartments. Next to it are stairs.",
    "Take the stairs up until you see a \"2\" on the wall and a door leading outside to the street.",
    "To the left should be Goodfellas Pizza. Walk around the corner and continue straight until you see a set of stairs leading up to Paris Baguette.",
    "Stop and look around a bit on the landing. It's easy to hop over into the garage from there.",
    "Continue up to the 1st Floor Garage.",
    "Walk toward the back lobby doors. That completes the route.",
  ];
  var HANDY_TRAC_PULL = [
    "The machine is on the wall to the right.",
    "Swipe the yellow Handy Trac key on the key ring.",
    "A screen asks for a password (see the White Binder).",
    "On the next screen, tap \"Pull Key\" and follow the prompts.",
    "For a lockout, hit \"Resident Lockout\" in the center of the prompts and type in the unit number.",
    "The black box next to the machine pops open. Find the key, close the box, then scan out of the Handy Trac.",
    "Log out in the top right corner.",
  ];
  var HANDY_TRAC_RETURN = ["Hit \"Return Key\".", "Swipe the Handy Trac key.", "Put the key back.", "Log out."];
  var SHIFT_REPORT = [
    "Go to Print, but DO NOT PRINT.",
    "Save as a PDF. It should do this automatically.",
    "Go to Outlook and email the shift report to the management team listed in the White Binder.",
    "Check the concierge team's Teams channel for messages addressed to the concierge team. The concierge team can reply there.",
  ];
  var HANDOFF = [
    "Organize the package room when able. People are having trouble finding their packages.",
    "Write the unit number in Sharpie where people can see it.",
    "Text the note writer only in emergencies, and not after 2am.",
  ];
  var COFFEE = [
    "To enter maintenance mode, press the circular icon at the top left of the screen.",
    "Press the bottom left of the screen, then the right corner. A pop-up asks for a code (see the White Binder).",
    "Refill everything as needed. Coffee is on the bottom shelves; powdered items are in the top cabinets.",
    "Use the spout to level the coffee beans.",
  ];
  var PATROL_RULES = ["Patrol at least once an hour once it gets dark.", "Pay special attention to camera P2 2006.", "Make sure the loading dock on P2 is closed."];

  var STEPS = [
    { id: "pinned", phase: "Start of shift", title: "Read the pinned alerts", pinned: true },
    { id: "teams-start", phase: "Start of shift", title: "Check the concierge team's Teams channel", lines: ["Look for messages addressed to the concierge team. The concierge team can reply in Teams."] },
    { id: "shiftnotes", phase: "Start of shift", title: "Check Shiftnotes", lines: ["Shiftnotes has moved from Microsoft Edge to Google Chrome."], suggested: true },
    { id: "cameras", phase: "Start of shift", title: "Check cameras 30 and 40 for homeless", lines: [], suggested: true },
    { id: "packages", phase: "During shift", title: "Log packages on the package log clipboard", lines: ["The clipboard is on the desk. Columns: date, resident and apartment."], suggested: true },
    { id: "teams-during", phase: "During shift", title: "Check the concierge team's Teams channel again", lines: ["Recurring check for messages addressed to the concierge team. The concierge team can reply in Teams."] },
    {
      id: "patrol-rule",
      phase: "After dark",
      title: "Patrol at least once an hour once it gets dark",
      lines: ["Dark falls around 4:45pm in December."].concat(PATROL_RULES.slice(1), ["Tap \"Patrol done\" above to log each patrol with the time."]),
      dark: true,
    },
    { id: "patrol-route", phase: "After dark", title: "Patrol route", lines: PATROL_ROUTE, numbered: true, dark: true },
    { id: "report", phase: "End of shift", title: "Shift report", lines: SHIFT_REPORT, numbered: true },
    { id: "handoff", phase: "End of shift", title: "Handoff to overnight", lines: HANDOFF },
  ];

  var REFERENCE = [
    {
      title: "Desk info",
      lines: [
        "Metro Non-Emergency: (615) 862-8600",
        "Check cameras 30 and 40 for homeless.",
        "Leasing office hours: Monday–Friday 9am–6pm, Saturday 10am–5pm, Sunday 1pm–5pm.",
        "Models: 305, 307, 613",
      ],
    },
    { title: "Patrol rules", lines: PATROL_RULES },
    { title: "Patrol route", lines: PATROL_ROUTE, numbered: true },
    { title: "Carriers", lines: ["Amazon, Better Trucks, DHL, FedEx, Lasership, UPS, USPS, GOFO, VEHO", "Codes are on the posted carrier sheet at the desk."] },
    { title: "Package log", lines: ["The package log clipboard is on the desk.", "Columns: date, resident and apartment."] },
    { title: "Shiftnotes", lines: ["Shiftnotes has moved from Microsoft Edge to Google Chrome."] },
    { title: "Handy Trac: pull a key", lines: HANDY_TRAC_PULL, numbered: true },
    { title: "Handy Trac: return a key", lines: HANDY_TRAC_RETURN, numbered: true },
    { title: "Coffee machine refill", lines: COFFEE, numbered: true },
    { title: "Shift report", lines: SHIFT_REPORT, numbered: true },
    { title: "Handoff to overnight", lines: HANDOFF },
  ];

  var SITUATIONS = [
    {
      title: "Lockout",
      lines: [
        "Ask for ID and verify the person through the system before helping.",
        "The rest of this note is only partly visible and unclear.",
        "In Handy Trac: tap \"Pull Key\", hit \"Resident Lockout\" in the center of the prompts, and type in the unit number. Full Handy Trac steps are under Quick Reference.",
      ],
    },
    {
      title: "Gate won't open",
      lines: [
        "Use a gate key from the drawer.",
        "You may have to cycle through the keys because they're fickle. You may need the numbered gate keys; make sure to sign them out.",
        "Always ask for the person's name and unit number, so leasing can reset their key the following day.",
      ],
    },
    {
      title: "Vacant-unit access",
      lines: [
        "If an apartment is vacant and a cleaner, painter or servicer asks for keys or access, let them up.",
        "This is allowed ONLY for vacant or empty units.",
        "If unsure, check the unit's status in Yardi:",
        "Future: a resident is coming but isn't there yet.",
        "Notice: the resident is leaving.",
        "Current: the resident lives in the unit.",
      ],
    },
    {
      title: "Belligerent person",
      lines: [
        "It doesn't matter whether the person is a resident or a guest.",
        "Call the non-emergency number if you feel unsafe and can't de-escalate.",
        "Metro Non-Emergency: (615) 862-8600",
      ],
      alert: true,
    },
    { title: "WiFi down", lines: ["Go to the WiFi options tab.", "Click \"1111 Church Leasing\", then Connect.", "If it doesn't work, try again. It can be finicky."] },
    { title: "Camera feed down", lines: ["Close the tab.", "Open a new tab.", "Go to bookmarks and click the bookmark labeled CAMERA.", "Repeat if needed."] },
  ];

  var LOGINS = ["Work computer", "Microsoft Teams", "Yardi", "Cameras", "Shiftnotes (in Chrome)", "Handy Trac", "Coffee machine maintenance code"];

  var TABS = [
    { id: "shift", label: "Shift" },
    { id: "notes", label: "Notes" },
    { id: "guests", label: "Authorized Guests" },
    { id: "reference", label: "Quick Reference" },
    { id: "situations", label: "Situations" },
    { id: "logins", label: "Logins" },
  ];

  var STORAGE_LINE = "Notes, pinned alerts and the guest list are stored only on this device and browser. Use the same device, or move the guest list with Export CSV / Import CSV.";

  // ---------- Storage ----------
  var KEYS = {
    shift: "concierge-1111-shift-v1",
    notes: "concierge-1111-notes-v1",
    alerts: "concierge-1111-alerts-v1",
    guests: "concierge-1111-guests-v1",
  };

  function loadJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable: data lasts for this visit only */
    }
  }
  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function str(v) {
    return typeof v === "string" ? v : "";
  }

  var savedShift = loadJSON(KEYS.shift, {});
  var state = {
    tab: "shift",
    picking: false,
    listView: false,
    cursor: null,
    confirmReset: false,
    shift: SHIFTS.some(function (s) { return s.id === savedShift.shift; }) ? savedShift.shift : null,
    statuses: savedShift.statuses && typeof savedShift.statuses === "object" ? savedShift.statuses : {},
    patrols: Array.isArray(savedShift.patrols) ? savedShift.patrols.filter(function (n) { return typeof n === "number"; }) : [],

    notes: (function () {
      var list = loadJSON(KEYS.notes, []);
      if (!Array.isArray(list)) return [];
      return list.map(function (n) {
        return { id: str(n.id) || newId(), text: str(n.text), date: str(n.date), archived: n.archived === true, createdAt: typeof n.createdAt === "number" ? n.createdAt : 0 };
      });
    })(),
    noteText: "",
    noteDate: "",
    editingNote: null,
    editNoteText: "",
    editNoteDate: "",
    confirmNoteDelete: null,
    showArchived: false,

    alerts: (function () {
      var list = loadJSON(KEYS.alerts, []);
      if (!Array.isArray(list)) return [];
      return list.map(function (a) { return { id: str(a.id) || newId(), text: str(a.text) }; }).filter(function (a) { return a.text; });
    })(),
    alertText: "",
    alertFormOpen: false,
    editingAlert: null,

    guests: (function () {
      var list = loadJSON(KEYS.guests, []);
      if (!Array.isArray(list)) return [];
      return list.map(normalizeGuest);
    })(),
    guestQuery: "",
    hideExpired: false,
    guestFormOpen: false,
    editingGuest: null,
    guestDraft: emptyGuest(),
    confirmGuestDelete: null,
    importMode: "add",
    pendingImport: null,
    guestMessage: "",
  };

  function persistShift() {
    saveJSON(KEYS.shift, { shift: state.shift, statuses: state.statuses, patrols: state.patrols });
  }
  function persistNotes() { saveJSON(KEYS.notes, state.notes); }
  function persistAlerts() { saveJSON(KEYS.alerts, state.alerts); }
  function persistGuests() { saveJSON(KEYS.guests, state.guests); }

  // ---------- Time (Nashville, Central) ----------
  function parts(ms, opts) {
    var o = { timeZone: "America/Chicago" };
    for (var k in opts) o[k] = opts[k];
    var out = {};
    new Intl.DateTimeFormat("en-US", o).formatToParts(new Date(ms)).forEach(function (p) { out[p.type] = p.value; });
    return out;
  }
  function minutesOf(ms) {
    var p = parts(ms, { hour: "numeric", minute: "numeric", hourCycle: "h23" });
    return (Number(p.hour || 0) % 24) * 60 + Number(p.minute || 0);
  }
  function isDarkAt(ms) {
    var m = minutesOf(ms);
    return m >= DARK_FROM || m < MORNING;
  }
  function inShiftHours(shift, ms) {
    var m = minutesOf(ms);
    if (shift === "morning") return m >= 7 * 60 && m < 15 * 60;
    if (shift === "evening" || shift === "double") return m >= (shift === "double" ? 7 * 60 : 15 * 60) && m < 23 * 60;
    return m >= 15 * 60 || m < 7 * 60;
  }
  function clockTime(ms) {
    return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" });
  }
  function shortDate(ms) {
    return new Date(ms).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/Chicago" });
  }
  function todayKey(ms) {
    var p = parts(ms, { year: "numeric", month: "2-digit", day: "2-digit" });
    return p.year + "-" + p.month + "-" + p.day;
  }
  function dayNumber(key) {
    var a = key.split("-").map(Number);
    return Math.round(Date.UTC(a[0], a[1] - 1, a[2]) / 86400000);
  }
  function displayDate(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return key;
    var a = key.split("-");
    return Number(a[1]) + "/" + Number(a[2]) + "/" + a[0].slice(2);
  }

  // ---------- DOM helpers ----------
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "value") el.value = v;
        else if (k === "checked") el.checked = !!v;
        else el.setAttribute(k, v === true ? "" : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return el;
  }
  function btn(label, kind, onClick, extra) {
    return h("button", { type: "button", class: "btn " + (kind || "quiet") + (extra ? " " + extra : ""), onclick: onClick }, [label]);
  }
  function lines(items, numbered) {
    if (!items || !items.length) return null;
    return h(numbered ? "ol" : "ul", { class: "lines" }, items.map(function (l) { return h("li", { text: l }); }));
  }

  // ---------- Shift logic ----------
  function stepsFor(shift) {
    var dark = shift !== "morning";
    return STEPS.filter(function (s) { return dark || !s.dark; });
  }
  function shiftLabel(id) {
    var s = SHIFTS.filter(function (x) { return x.id === id; })[0];
    return s ? s.label + " " + s.hours : "";
  }
  function currentStepInfo() {
    var steps = stepsFor(state.shift);
    var idx = -1;
    if (state.cursor) idx = steps.findIndex(function (s) { return s.id === state.cursor; });
    if (idx < 0) idx = steps.findIndex(function (s) { return !state.statuses[s.id]; });
    if (idx < 0) idx = steps.length;
    return { steps: steps, index: idx, step: idx < steps.length ? steps[idx] : null };
  }
  function mark(id, status) {
    state.statuses[id] = status;
    var steps = stepsFor(state.shift);
    var i = steps.findIndex(function (s) { return s.id === id; });
    state.cursor = i + 1 < steps.length ? steps[i + 1].id : null;
    persistShift();
    render();
  }
  function unmark(id) {
    delete state.statuses[id];
    state.cursor = id;
    persistShift();
    render();
  }

  // ---------- Pinned alerts (user-entered) ----------
  function pinnedAlertCard(editable) {
    var children = [h("div", { class: "between" }, [
      h("div", { class: "alert-title", text: "PINNED ALERTS" }),
      editable && !state.alertFormOpen
        ? btn("Add alert", "outline", function () { state.alertFormOpen = true; state.editingAlert = null; state.alertText = ""; render(); }, "small")
        : null,
    ])];
    if (state.alerts.length === 0 && !state.alertFormOpen) {
      children.push(h("p", { class: "body sub", text: "No pinned alerts. Tap \"Add alert\" to add one." }));
    }
    state.alerts.forEach(function (a) {
      if (editable && state.editingAlert === a.id) {
        children.push(alertForm());
        return;
      }
      children.push(h("div", { class: "note-sep" }, [
        h("p", { class: "body", style: "font-weight:600", text: a.text }),
        editable
          ? h("div", { class: "row" }, [
              btn("Edit", "quiet", function () { state.editingAlert = a.id; state.alertText = a.text; state.alertFormOpen = true; render(); }, "small"),
              btn("Delete", "outline", function () { state.alerts = state.alerts.filter(function (x) { return x.id !== a.id; }); persistAlerts(); render(); }, "small"),
            ])
          : null,
      ]));
    });
    if (editable && state.alertFormOpen && state.editingAlert === null) children.push(alertForm());
    return h("div", { class: "card alert-card stack-sm" }, children);
  }
  function alertForm() {
    var ta = h("textarea", { rows: "2", placeholder: "Write a pinned alert", "aria-label": "Pinned alert", oninput: function (e) { state.alertText = e.target.value; } });
    ta.value = state.alertText;
    return h("div", { class: "stack-sm" }, [
      ta,
      h("div", { class: "row" }, [
        btn("Save alert", "primary", function () {
          var t = state.alertText.trim();
          if (!t) return;
          if (state.editingAlert) state.alerts = state.alerts.map(function (a) { return a.id === state.editingAlert ? { id: a.id, text: t } : a; });
          else state.alerts.push({ id: newId(), text: t });
          state.alertText = "";
          state.editingAlert = null;
          state.alertFormOpen = false;
          persistAlerts();
          render();
        }, "med"),
        btn("Cancel", "quiet", function () { state.alertFormOpen = false; state.editingAlert = null; state.alertText = ""; render(); }, "med"),
      ]),
    ]);
  }

  // ---------- Notes ----------
  function sortNotes(list, today) {
    function group(n) { return n.date && n.date >= today ? 0 : n.date ? 2 : 1; }
    return list.slice().sort(function (a, b) {
      var ga = group(a), gb = group(b);
      if (ga !== gb) return ga - gb;
      if (ga === 0) return a.date.localeCompare(b.date) || b.createdAt - a.createdAt;
      if (ga === 2) return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      return b.createdAt - a.createdAt;
    });
  }
  function noteDateLabel(n, today) {
    if (!n.date) return "No date";
    if (n.date === today) return "Today · " + displayDate(n.date);
    if (n.date < today) return "Past · " + displayDate(n.date);
    return displayDate(n.date);
  }
  function field(label, input) {
    return h("div", { class: "field" }, [h("label", { text: label }), input]);
  }
  function textarea(value, placeholder, oninput, rows) {
    var ta = h("textarea", { rows: String(rows || 2), placeholder: placeholder, oninput: function (e) { oninput(e.target.value); } });
    ta.value = value;
    return ta;
  }
  function dateInput(value, oninput) {
    var i = h("input", { type: "date", oninput: function (e) { oninput(e.target.value); } });
    i.value = value || "";
    return i;
  }
  function textInput(value, placeholder, oninput, extraClass) {
    var i = h("input", { type: "text", placeholder: placeholder, class: extraClass || null, oninput: function (e) { oninput(e.target.value); } });
    i.value = value || "";
    return i;
  }

  function noteCard(n, today) {
    if (state.editingNote === n.id) {
      return h("div", { class: "card stack-sm" }, [
        field("Note", textarea(state.editNoteText, "Write a note", function (v) { state.editNoteText = v; }, 3)),
        field("Date (optional)", dateInput(state.editNoteDate, function (v) { state.editNoteDate = v; })),
        h("div", { class: "row" }, [
          btn("Save", "primary", function () {
            var t = state.editNoteText.trim();
            if (!t) return;
            state.notes = state.notes.map(function (x) { return x.id === n.id ? Object.assign({}, x, { text: t, date: state.editNoteDate }) : x; });
            state.editingNote = null;
            persistNotes();
            render();
          }, "med"),
          btn("Cancel", "quiet", function () { state.editingNote = null; render(); }, "med"),
        ]),
      ]);
    }
    var actions;
    if (state.confirmNoteDelete === n.id) {
      actions = h("div", { class: "stack-sm" }, [
        h("p", { class: "body", text: "Delete this note?" }),
        h("div", { class: "row" }, [
          btn("Delete", "primary", function () { state.notes = state.notes.filter(function (x) { return x.id !== n.id; }); state.confirmNoteDelete = null; persistNotes(); render(); }, "med"),
          btn("Keep", "quiet", function () { state.confirmNoteDelete = null; render(); }, "med"),
        ]),
      ]);
    } else {
      actions = h("div", { class: "row" }, [
        btn("Edit", "quiet", function () { state.editingNote = n.id; state.editNoteText = n.text; state.editNoteDate = n.date; state.confirmNoteDelete = null; render(); }, "med"),
        btn(n.archived ? "Restore" : "Archive", "quiet", function () { state.notes = state.notes.map(function (x) { return x.id === n.id ? Object.assign({}, x, { archived: !x.archived }) : x; }); persistNotes(); render(); }, "med"),
        btn("Delete", "outline", function () { state.confirmNoteDelete = n.id; render(); }, "med"),
      ]);
    }
    return h("div", { class: "card stack-sm", style: n.archived ? "opacity:0.7" : null }, [
      h("div", { class: "small", style: "font-style:normal;font-weight:600", text: noteDateLabel(n, today) + (n.archived ? " · Archived" : "") }),
      h("p", { class: "body", style: "font-size:20px;font-weight:500", text: n.text }),
      actions,
    ]);
  }

  function todaysNotesCard(today) {
    var list = sortNotes(state.notes.filter(function (n) { return !n.archived && (n.date === "" || n.date === today); }), today);
    var children = [
      h("div", { class: "between" }, [
        h("h2", { style: "font-size:22px", text: "Today's notes" }),
        btn("All notes", "quiet", function () { state.tab = "notes"; render(); }, "small"),
      ]),
    ];
    if (list.length === 0) children.push(h("p", { class: "body sub", text: "No notes for today." }));
    list.forEach(function (n) {
      children.push(h("div", { class: "note-sep" }, [
        h("span", { class: "small", style: "font-style:normal;font-weight:600", text: n.date ? "Today · " + displayDate(n.date) : "No date" }),
        h("span", { class: "body", style: "font-weight:500", text: n.text }),
      ]));
    });
    return h("div", { class: "card stack-sm", style: "background:var(--accent)" }, children);
  }

  function notesTab(today) {
    var active = sortNotes(state.notes.filter(function (n) { return !n.archived; }), today);
    var archived = sortNotes(state.notes.filter(function (n) { return n.archived; }), today);
    var out = [
      h("h2", { style: "font-size:26px", text: "Rolling notes" }),
      h("div", { class: "card stack-sm" }, [
        field("New note", textarea(state.noteText, "Write a note", function (v) { state.noteText = v; })),
        field("Date (optional)", dateInput(state.noteDate, function (v) { state.noteDate = v; })),
        btn("Add note", state.noteText.trim() ? "primary" : "quiet", function () {
          var t = state.noteText.trim();
          if (!t) return;
          state.notes.push({ id: newId(), text: t, date: state.noteDate, archived: false, createdAt: Date.now() });
          state.noteText = "";
          state.noteDate = "";
          persistNotes();
          render();
        }),
      ]),
      h("div", { class: "stack-sm" }, [h("div", { class: "label-caps", text: "Active notes (" + active.length + ")" })].concat(
        active.length === 0 ? [h("p", { class: "body sub", text: "No active notes." })] : active.map(function (n) { return noteCard(n, today); })
      )),
    ];
    if (archived.length > 0) {
      out.push(h("div", { class: "stack-sm" }, [btn(state.showArchived ? "Hide archived" : "Show archived (" + archived.length + ")", "outline", function () { state.showArchived = !state.showArchived; render(); }, "med")].concat(
        state.showArchived ? archived.map(function (n) { return noteCard(n, today); }) : []
      )));
    }
    out.push(h("p", { class: "storage", text: STORAGE_LINE }));
    return out;
  }

  // ---------- Guests ----------
  function emptyGuest() {
    return { id: "", guest: "", resident: "", unit: "", authorized: "", expires: "", noEnd: true, notes: "" };
  }
  function normalizeGuest(g) {
    g = g || {};
    var expires = str(g.expires);
    return {
      id: str(g.id) || newId(),
      guest: str(g.guest),
      resident: str(g.resident),
      unit: str(g.unit),
      authorized: str(g.authorized),
      expires: expires,
      noEnd: g.noEnd === true || expires === "",
      notes: str(g.notes),
    };
  }
  function guestStatus(g, today) {
    if (g.noEnd || !g.expires || !/^\d{4}-\d{2}-\d{2}$/.test(g.expires)) return "active";
    var diff = dayNumber(g.expires) - dayNumber(today);
    if (diff < 0) return "expired";
    if (diff <= 7) return "soon";
    return "active";
  }
  var GUEST_HEADERS = ["Guest name", "Resident name", "Unit", "Date authorized", "Expiration date", "No end date", "Notes"];
  function csvCell(v) {
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function guestsToCsv(list) {
    var rows = [GUEST_HEADERS].concat(list.map(function (g) {
      return [g.guest, g.resident, g.unit, g.authorized, g.noEnd ? "" : g.expires, g.noEnd ? "yes" : "no", g.notes];
    }));
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
  }
  function parseCsv(text) {
    var rows = [], row = [], cell = "", quoted = false;
    var src = text.replace(/^\uFEFF/, "");
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (quoted) {
        if (ch === '"') {
          if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
        } else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && src[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ""; }); });
  }
  function parseDateCell(v) {
    var t = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t);
    if (!m) return t;
    var y = m[3].length === 2 ? "20" + m[3] : m[3];
    return y + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0");
  }
  function csvToGuests(text) {
    var rows = parseCsv(text);
    if (!rows.length) return [];
    var header = rows[0].map(function (x) { return x.trim().toLowerCase(); });
    var hasHeader = header.some(function (x) { return x.indexOf("guest") >= 0; });
    function col(names, fallback) {
      var i = header.findIndex(function (x) { return names.indexOf(x) >= 0; });
      return i >= 0 ? i : fallback;
    }
    var idx = hasHeader
      ? {
          guest: col(["guest name", "guest"], 0),
          resident: col(["resident name", "resident"], 1),
          unit: col(["unit", "unit number", "apartment"], 2),
          authorized: col(["date authorized", "authorized"], 3),
          expires: col(["expiration date", "expires", "expiration"], 4),
          noEnd: col(["no end date"], 5),
          notes: col(["notes", "note"], 6),
        }
      : { guest: 0, resident: 1, unit: 2, authorized: 3, expires: 4, noEnd: 5, notes: 6 };
    var body = hasHeader ? rows.slice(1) : rows;
    function at(r, i) { return i < r.length ? r[i].trim() : ""; }
    return body
      .map(function (r) {
        var expires = parseDateCell(at(r, idx.expires));
        var noEndText = at(r, idx.noEnd).toLowerCase();
        var noEnd = ["yes", "y", "true", "1", "no end date"].indexOf(noEndText) >= 0 || expires === "";
        return normalizeGuest({
          id: newId(),
          guest: at(r, idx.guest),
          resident: at(r, idx.resident),
          unit: at(r, idx.unit),
          authorized: parseDateCell(at(r, idx.authorized)),
          expires: noEnd ? "" : expires,
          noEnd: noEnd,
          notes: at(r, idx.notes),
        });
      })
      .filter(function (g) { return g.guest || g.resident || g.unit; });
  }

  var fileInput = null;
  function exportGuests(today) {
    try {
      var blob = new Blob([guestsToCsv(state.guests)], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "1111-authorized-guests-" + today + ".csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      state.guestMessage = "Exported " + state.guests.length + (state.guests.length === 1 ? " guest." : " guests.");
    } catch (e) {
      state.guestMessage = "Export didn't work in this browser.";
    }
    render();
  }

  function guestForm() {
    var d = state.guestDraft;
    function set(k, v) { state.guestDraft[k] = v; }
    var children = [
      h("h3", { text: state.editingGuest === null ? "Add guest" : "Edit guest" }),
      field("Guest name", textInput(d.guest, "Guest's name", function (v) { set("guest", v); })),
      field("Resident name", textInput(d.resident, "Resident who authorized them", function (v) { set("resident", v); })),
      field("Unit number", textInput(d.unit, "Unit number", function (v) { set("unit", v); })),
      field("Date authorized", dateInput(d.authorized, function (v) { set("authorized", v); })),
      h("label", { class: "check" }, [
        h("input", { type: "checkbox", checked: d.noEnd, onchange: function (e) { set("noEnd", e.target.checked); if (e.target.checked) set("expires", ""); render(); } }),
        "No end date",
      ]),
    ];
    if (!d.noEnd) children.push(field("Expiration date", dateInput(d.expires, function (v) { set("expires", v); })));
    children.push(field("Notes (optional)", textInput(d.notes, "Anything the desk should know", function (v) { set("notes", v); })));
    children.push(h("div", { class: "row" }, [
      btn("Save guest", "primary", function () {
        var g = Object.assign({}, state.guestDraft);
        g.guest = g.guest.trim(); g.resident = g.resident.trim(); g.unit = g.unit.trim(); g.notes = g.notes.trim();
        if (!g.guest && !g.resident && !g.unit) return;
        var noEnd = g.noEnd || !g.expires;
        g.noEnd = noEnd;
        g.expires = noEnd ? "" : g.expires;
        if (state.editingGuest === null) state.guests.push(Object.assign(g, { id: newId() }));
        else state.guests = state.guests.map(function (x) { return x.id === state.editingGuest ? Object.assign(g, { id: state.editingGuest }) : x; });
        state.guestFormOpen = false;
        state.editingGuest = null;
        persistGuests();
        render();
      }),
      btn("Cancel", "quiet", function () { state.guestFormOpen = false; state.editingGuest = null; render(); }),
    ]));
    return h("div", { class: "card stack-sm" }, children);
  }

  function guestsTab(today) {
    var q = state.guestQuery.trim().toLowerCase();
    var rows = state.guests
      .map(function (g) { return { g: g, status: guestStatus(g, today) }; })
      .filter(function (r) { return !q || [r.g.guest, r.g.resident, r.g.unit].some(function (v) { return v.toLowerCase().indexOf(q) >= 0; }); })
      .filter(function (r) { return !(state.hideExpired && r.status === "expired"); })
      .sort(function (a, b) {
        var ra = a.status === "expired" ? 1 : 0, rb = b.status === "expired" ? 1 : 0;
        if (ra !== rb) return ra - rb;
        return a.g.guest.localeCompare(b.g.guest) || a.g.unit.localeCompare(b.g.unit, undefined, { numeric: true });
      });
    var expiredCount = state.guests.filter(function (g) { return guestStatus(g, today) === "expired"; }).length;

    var search = h("input", { type: "search", class: "search", placeholder: "Search guest, resident or unit", "aria-label": "Search authorized guests", oninput: function (e) {
      state.guestQuery = e.target.value;
      renderKeepingFocus();
    } });
    search.value = state.guestQuery;

    function badge(status) {
      return h("span", { class: "badge " + status, text: status === "active" ? "Active" : status === "soon" ? "Expires within 7 days" : "Expired" });
    }


    var out = [
      h("h2", { style: "font-size:26px", text: "Authorized guests" }),
      search,
      h("div", { class: "row" }, [
        btn("Add guest", "primary", function () { state.editingGuest = null; state.guestDraft = emptyGuest(); state.guestFormOpen = true; state.confirmGuestDelete = null; render(); }),
        btn(state.hideExpired ? "Show expired" : "Hide expired", "outline", function () { state.hideExpired = !state.hideExpired; render(); }),
      ]),
    ];
    if (state.guestFormOpen) out.push(guestForm());

    if (state.guests.length === 0) {
      out.push(h("div", { class: "card", style: "text-align:center;padding:28px" }, [h("p", { class: "body sub", style: "font-size:20px", text: "Add guests from the written log" })]));
    } else {
      var list = [h("div", { class: "label-caps", text: rows.length + " shown · " + state.guests.length + " total" + (expiredCount ? " · " + expiredCount + " expired" : "") })];
      rows.forEach(function (r) {
        var g = r.g;
        var actions;
        if (state.confirmGuestDelete === g.id) {
          actions = h("div", { class: "stack-sm" }, [
            h("p", { class: "body", text: "Delete this guest?" }),
            h("div", { class: "row" }, [
              btn("Delete", "primary", function () { state.guests = state.guests.filter(function (x) { return x.id !== g.id; }); state.confirmGuestDelete = null; persistGuests(); render(); }, "med"),
              btn("Keep", "quiet", function () { state.confirmGuestDelete = null; render(); }, "med"),
            ]),
          ]);
        } else {
          actions = h("div", { class: "row" }, [
            btn("Edit", "quiet", function () { state.editingGuest = g.id; state.guestDraft = Object.assign({}, g); state.guestFormOpen = true; state.confirmGuestDelete = null; render(); }, "med"),
            btn("Delete", "outline", function () { state.confirmGuestDelete = g.id; render(); }, "med"),
          ]);
        }
        list.push(h("div", { class: "card stack-sm" + (r.status === "expired" ? " expired-row" : "") }, [
          h("div", { class: "between" }, [h("span", { style: "font-size:22px;font-weight:700", text: g.guest || "(no guest name)" }), badge(r.status)]),
          h("div", { style: "font-size:18px", text: "Resident: " + (g.resident || "—") + " · Unit " + (g.unit || "—") }),
          h("div", { class: "sub", style: "font-size:16px", text: "Authorized " + (g.authorized ? displayDate(g.authorized) : "—") + " · " + (g.noEnd || !g.expires ? "No end date" : "Expires " + displayDate(g.expires)) }),
          g.notes ? h("div", { class: "sub", style: "font-size:16px", text: g.notes }) : null,
          actions,
        ]));
      });
      out.push(h("div", { class: "stack-sm" }, list));
    }

    if (!fileInput) {
      fileInput = h("input", { type: "file", accept: ".csv,text/csv", style: "display:none", onchange: function (e) {
        var file = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var parsed = csvToGuests(typeof reader.result === "string" ? reader.result : "");
          if (!parsed.length) { state.guestMessage = "No guest rows found in that file."; render(); return; }
          state.pendingImport = parsed;
          state.guestMessage = "";
          render();
        };
        reader.readAsText(file);
      } });
    }

    var backup = [
      h("div", { class: "label-caps", text: "Backup and move" }),
      h("div", { class: "row" }, [
        btn("Export CSV", "quiet", function () { exportGuests(today); }, "med"),
        btn("Import CSV", "quiet", function () { fileInput.click(); }, "med"),
        fileInput,
      ]),
      h("div", { class: "row", style: "gap:8px" }, [
        h("span", { class: "sub", style: "font-size:15px", text: "When importing:" }),
        btn("Add to list", state.importMode === "add" ? "primary" : "outline", function () { state.importMode = "add"; render(); }, "small"),
        btn("Replace list", state.importMode === "replace" ? "primary" : "outline", function () { state.importMode = "replace"; render(); }, "small"),
      ]),
    ];
    if (state.pendingImport !== null) {
      var n = state.pendingImport.length;
      backup.push(h("div", { class: "stack-sm" }, [
        h("p", { class: "body", text: (state.importMode === "replace" ? "Replace the current list with " : "Add ") + n + (n === 1 ? " guest" : " guests") + " from the file?" }),
        h("div", { class: "row" }, [
          btn("Import", "primary", function () {
            var count = state.pendingImport.length;
            if (state.importMode === "replace") state.guests = state.pendingImport;
            else state.guests = state.guests.concat(state.pendingImport);
            state.guestMessage = (state.importMode === "replace" ? "Replaced the list with " : "Added ") + count + (count === 1 ? " guest" : " guests") + " from the file.";
            state.pendingImport = null;
            persistGuests();
            render();
          }, "med"),
          btn("Cancel", "quiet", function () { state.pendingImport = null; render(); }, "med"),
        ]),
      ]));
    }
    if (state.guestMessage) backup.push(h("p", { class: "sub", style: "font-size:15px", text: state.guestMessage }));
    backup.push(h("p", { class: "storage", text: "CSV columns: " + GUEST_HEADERS.join(", ") + "." }));
    out.push(h("div", { class: "card stack-sm" }, backup));
    out.push(h("p", { class: "storage", text: STORAGE_LINE }));
    return out;
  }

  // ---------- Shift tab ----------
  function clockBar(now) {
    var dark = isDarkAt(now);
    return h("div", { class: "card between" }, [
      h("div", {}, [
        h("div", { class: "clock", id: "clock", text: clockTime(now) }),
        h("div", { class: "sub", style: "font-size:15px", id: "clock-date", text: shortDate(now) + " · Central" }),
      ]),
      h("div", { class: "pill" + (dark ? " dark" : ""), id: "clock-pill", text: dark ? "Dark hours · patrol hourly" : "Daylight" }),
    ]);
  }

  function patrolPanel(now) {
    if (state.shift === null) return null;
    var dark = isDarkAt(now);
    var last = state.patrols.length ? state.patrols[state.patrols.length - 1] : null;
    var due = dark && inShiftHours(state.shift, now) && (last === null || now - last >= 60 * 60 * 1000);
    var msg;
    if (state.shift === "morning") msg = h("p", { class: "body", text: "This shift ends at 3pm, before dark (about 4:45pm in December), so there are no hourly patrols." });
    else if (due) msg = h("p", { class: "body", style: "font-size:24px;font-weight:700", text: "Do patrol now" });
    else if (dark) msg = h("p", { class: "body", text: last !== null ? "Last patrol logged at " + clockTime(last) + ". Next one within the hour." : "Dark hours. Patrol at least once an hour." });
    else msg = h("p", { class: "body", text: "Hourly patrols start once it gets dark, about 4:45pm in December." });
    var children = [msg];
    if (state.shift !== "morning") {
      children.push(h("div", { class: "row" }, [btn("Patrol done", "primary", function () { state.patrols.push(Date.now()); persistShift(); render(); })]));
    }
    if (state.patrols.length) {
      children.push(h("div", { class: "stack-sm" }, [
        h("div", { class: "sub", style: "font-size:15px;font-weight:600", text: "Patrol log (" + state.patrols.length + ")" }),
        h("ul", { class: "lines", style: "font-size:17px" }, state.patrols.map(function (p, i) { return h("li", { text: "Patrol " + (i + 1) + " · " + clockTime(p) + " · " + shortDate(p) }); })),
        h("div", {}, [btn("Undo last patrol", "outline", function () { state.patrols.pop(); persistShift(); render(); }, "small")]),
      ]));
    }
    return h("div", { class: "card stack-sm", style: due ? "background:var(--warn-bg);border-color:var(--danger)" : null }, children);
  }

  function picker() {
    var children = [h("h2", { text: "Which shift are you working?" })];
    SHIFTS.forEach(function (s) {
      children.push(h("button", { type: "button", class: "btn " + (state.shift === s.id ? "primary" : "outline"), style: "min-height:72px;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left", onclick: function () {
        if (state.shift !== s.id) { state.shift = s.id; state.statuses = {}; state.patrols = []; }
        state.picking = false; state.cursor = null; state.listView = false;
        persistShift(); render();
      } }, [h("span", { text: s.label }), h("span", { style: "font-weight:500", text: s.hours })]));
    });
    children.push(h("p", { class: "small", style: "font-style:normal", text: "The Double is assumed to be 7am–11pm. Double (overnight), 3pm–7am, is also here in case that is your double." }));
    if (state.picking && state.shift !== null) children.push(btn("Back to shift", "quiet", function () { state.picking = false; render(); }));
    return h("div", { class: "stack-sm", style: "gap:12px" }, children);
  }

  function stepCard(info) {
    var step = info.step;
    if (!step) {
      var finished = info.steps.filter(function (s) { return state.statuses[s.id]; }).length;
      return h("div", { class: "card stack-sm" }, [
        h("h2", { style: "font-size:26px", text: finished === info.steps.length ? "All steps finished" : "End of the list" }),
        h("p", { class: "body", text: finished + " of " + info.steps.length + " steps marked. Open the full list to go back to any step." }),
      ]);
    }
    var st = state.statuses[step.id];
    return h("div", { class: "card stack-sm", style: "gap:14px" }, [
      h("div", { class: "between" }, [
        h("span", { class: "label-caps", text: step.phase }),
        h("span", { class: "faint", style: "font-size:14px", text: "Step " + (info.index + 1) + " of " + info.steps.length }),
      ]),
      h("h2", { style: "font-size:26px;line-height:1.25", text: step.title }),
      step.suggested ? h("div", { class: "small", text: "suggested" }) : null,
      step.pinned ? pinnedAlertCard(true) : lines(step.lines, step.numbered),
      st ? h("div", { style: "font-size:16px;color:" + (st === "done" ? "var(--success)" : "var(--sub)"), text: "Marked " + st }) : null,
      h("div", { class: "row" }, [
        btn("Done", "primary", function () { mark(step.id, "done"); }),
        btn("Skip", "quiet", function () { mark(step.id, "skipped"); }),
      ]),
      info.index > 0 ? h("div", {}, [btn("Previous step", "outline", function () { state.cursor = info.steps[info.index - 1].id; render(); }, "small")]) : null,
    ]);
  }

  function fullList(info) {
    var out = [];
    PHASES.filter(function (p) { return info.steps.some(function (s) { return s.phase === p; }); }).forEach(function (p) {
      var group = [h("div", { class: "label-caps", text: p })];
      info.steps.forEach(function (s, i) {
        if (s.phase !== p) return;
        var st = state.statuses[s.id];
        group.push(h("button", { type: "button", class: "btn outline list-item", onclick: function () { state.cursor = s.id; state.listView = false; render(); } }, [
          h("span", { class: "dot" + (st === "done" ? " done" : ""), "aria-hidden": "true", text: st === "done" ? "✓" : st === "skipped" ? "–" : String(i + 1) }),
          h("span", { class: st === "skipped" ? "strike" : null, style: "flex:1" }, [s.title, s.suggested ? h("span", { class: "small", style: "margin-left:8px", text: "suggested" }) : null]),
          h("span", { class: "faint", style: "font-size:14px", text: st === "done" ? "Done" : st === "skipped" ? "Skipped" : "" }),
        ]));
      });
      out.push(h("div", { class: "stack-sm", style: "gap:8px" }, group));
    });
    if (info.step && state.statuses[info.step.id]) out.push(btn("Undo this step", "quiet", function () { unmark(info.step.id); }));
    return h("div", { class: "stack" }, out);
  }

  function shiftTab(now, today) {
    var out = [clockBar(now)];
    if (state.shift === null || state.picking) {
      out.push(pinnedAlertCard(true));
      out.push(todaysNotesCard(today));
      if (state.shift === null && !state.picking) out.push(btn("Start Shift", "primary", function () { state.picking = true; render(); }, "start"));
      else out.push(picker());
      return out;
    }
    var info = currentStepInfo();
    var finished = info.steps.filter(function (s) { return state.statuses[s.id]; }).length;
    out.push(h("div", { class: "stack-sm", style: "gap:6px" }, [
      h("div", { class: "between sub", style: "font-size:15px" }, [h("span", { style: "font-weight:600", text: shiftLabel(state.shift) }), h("span", { text: finished + " of " + info.steps.length + " steps" })]),
      h("div", { class: "progress-track" }, [h("div", { class: "progress-fill", style: "width:" + (info.steps.length ? (finished / info.steps.length) * 100 : 0) + "%" })]),
    ]));
    out.push(pinnedAlertCard(true));
    out.push(todaysNotesCard(today));
    out.push(patrolPanel(now));
    out.push(h("div", { class: "row" }, [btn(state.listView ? "One step at a time" : "Full list", state.listView ? "primary" : "quiet", function () { state.listView = !state.listView; render(); }, "med")]));
    out.push(state.listView ? fullList(info) : stepCard(info));
    if (!state.listView && info.step && state.statuses[info.step.id]) out.push(btn("Undo this step", "outline", function () { unmark(info.step.id); }));
    var reset;
    if (state.confirmReset) {
      reset = h("div", { class: "card stack-sm" }, [
        h("p", { class: "body", text: "End this shift? Your checked steps and patrol log will be cleared. Notes, pinned alerts and guests stay." }),
        h("div", { class: "row" }, [
          btn("Yes, end shift", "primary", function () { state.shift = null; state.statuses = {}; state.patrols = []; state.picking = false; state.cursor = null; state.listView = false; state.confirmReset = false; persistShift(); render(); }),
          btn("Keep going", "quiet", function () { state.confirmReset = false; render(); }),
        ]),
      ]);
    } else {
      reset = h("div", { class: "row" }, [
        btn("Change shift", "quiet", function () { state.picking = true; render(); }),
        btn("Reset / End shift", "outline", function () { state.confirmReset = true; render(); }),
      ]);
    }
    out.push(h("div", { class: "divider stack-sm" }, [reset]));
    return out;
  }

  // ---------- Reference-style tabs ----------
  function cardList(cards) {
    return cards.map(function (k) {
      return h("div", { class: "card" + (k.alert ? " alert-card" : "") }, [h("h3", { text: k.title }), lines(k.lines, k.numbered)]);
    });
  }
  function loginsTab() {
    return LOGINS.map(function (name) {
      return h("div", { class: "card login-row" }, [
        h("span", { style: "font-size:20px;font-weight:600", text: name }),
        h("span", { class: "sub", style: "font-size:16px", text: "See the White Binder" }),
      ]);
    });
  }

  function renderKeepingFocus() {
    var active = document.activeElement;
    var isSearch = active && active.classList && active.classList.contains("search");
    var pos = isSearch && active.selectionStart !== null ? active.selectionStart : null;
    render();
    if (isSearch) {
      var s = document.querySelector("input.search");
      if (s) {
        s.focus();
        if (pos !== null) { try { s.setSelectionRange(pos, pos); } catch (e) {} }
      }
    }
  }

  // ---------- Render ----------
  var tabsEl = document.getElementById("tabs");
  var appEl = document.getElementById("app");

  function render() {
    var now = Date.now();
    var today = todayKey(now);
    tabsEl.textContent = "";
    TABS.forEach(function (t) {
      var b = btn(t.label, state.tab === t.id ? "primary" : "quiet", function () { state.tab = t.id; render(); }, "tab");
      b.setAttribute("aria-pressed", state.tab === t.id ? "true" : "false");
      tabsEl.appendChild(b);
    });
    appEl.textContent = "";
    var blocks = [];
    if (state.tab === "shift") blocks = shiftTab(now, today);
    else if (state.tab === "notes") blocks = notesTab(today);
    else if (state.tab === "guests") blocks = guestsTab(today);
    else if (state.tab === "reference") blocks = cardList(REFERENCE);
    else if (state.tab === "situations") blocks = [pinnedAlertCard(true)].concat(cardList(SITUATIONS));
    else if (state.tab === "logins") blocks = loginsTab();
    blocks.forEach(function (b) { if (b) appEl.appendChild(b); });
  }

  // Update the clock in place so typing in a field isn't interrupted.
  function tick() {
    var now = Date.now();
    var c = document.getElementById("clock");
    if (c) c.textContent = clockTime(now);
    var d = document.getElementById("clock-date");
    if (d) d.textContent = shortDate(now) + " · Central";
    var pill = document.getElementById("clock-pill");
    var dark = isDarkAt(now);
    if (pill) { pill.textContent = dark ? "Dark hours · patrol hourly" : "Daylight"; pill.className = "pill" + (dark ? " dark" : ""); }
  }

  render();
  window.setInterval(tick, 15000);

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* offline mode unavailable */ });
    });
  }
})();
