// TaskFlow front-end. Everything is rendered with textContent (never innerHTML),
// so task titles and descriptions are always displayed as plain text.
const API = "/api/tasks";
let tasks = [];
let filter = "all";

const $ = (id) => document.getElementById(id);

async function request(url, options = {}) {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    if (!res.ok) {
        let detail = "Request failed (" + res.status + ")";
        try { detail = (await res.json()).detail || detail; } catch (e) { /* no body */ }
        throw new Error(detail);
    }
    return res.status === 204 ? null : res.json();
}

async function load() {
    tasks = await request(API);
    render();
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function render() {
    $("stat-open").textContent = tasks.filter((t) => !t.done).length;
    $("stat-done").textContent = tasks.filter((t) => t.done).length;
    $("stat-high").textContent = tasks.filter((t) => !t.done && t.priority === "HIGH").length;

    const visible = tasks.filter((t) =>
        filter === "all" || (filter === "done" ? t.done : !t.done));

    const list = $("tasks");
    list.replaceChildren();
    for (const t of visible) {
        const li = el("li", "task " + t.priority + (t.done ? " done" : ""));

        const check = el("input");
        check.type = "checkbox";
        check.checked = t.done;
        check.setAttribute("aria-label", "Mark as done");
        check.addEventListener("change", () => toggle(t, check.checked));

        const body = el("div");
        body.append(el("div", "title", t.title));
        if (t.description) body.append(el("div", "desc", t.description));
        body.append(el("div", "meta",
            t.priority.toLowerCase() + " priority · created " + new Date(t.createdAt).toLocaleString()));

        const del = el("button", "delete", "✕");
        del.setAttribute("aria-label", "Delete task");
        del.addEventListener("click", () => remove(t));

        li.append(check, body, del);
        list.append(li);
    }
    $("empty").style.display = visible.length ? "none" : "block";
}

async function toggle(t, done) {
    try {
        await request(API + "/" + t.id, {
            method: "PUT",
            body: JSON.stringify({ title: t.title, description: t.description, priority: t.priority, done }),
        });
        await load();
    } catch (e) { $("error").textContent = e.message; }
}

async function remove(t) {
    try {
        await request(API + "/" + t.id, { method: "DELETE" });
        await load();
    } catch (e) { $("error").textContent = e.message; }
}

$("task-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("error").textContent = "";
    try {
        await request(API, {
            method: "POST",
            body: JSON.stringify({
                title: $("title").value,
                description: $("description").value || null,
                priority: $("priority").value,
            }),
        });
        event.target.reset();
        await load();
    } catch (e) { $("error").textContent = e.message; }
});

document.querySelectorAll(".filter").forEach((btn) =>
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        filter = btn.dataset.filter;
        render();
    }));

load().catch((e) => { $("error").textContent = e.message; });
