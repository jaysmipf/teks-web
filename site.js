// teks.page: opening a link to a standard, and Search.

// A link to "/v1114/#3.A" opens the section holding that standard and
// scrolls it into view, since closed <details> hide their lines.
function openTarget() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const section = target.closest("details");
    if (section) section.open = true;
    target.scrollIntoView({ block: "center" });
}

window.addEventListener("hashchange", openTarget);
document.addEventListener("DOMContentLoaded", openTarget);

// --- Search -------------------------------------------------------------

const searchRoot = document.getElementById("search");

if (searchRoot) {
    const input = document.getElementById("q");
    const list = document.getElementById("results");
    const count = document.getElementById("count");
    const buttons = searchRoot.querySelectorAll(".scope button");
    const params = new URLSearchParams(location.search);
    let scope = params.get("in") === "standards" ? "standards" : "courses";
    let index = null;

    input.value = params.get("q") || "";

    const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    function mark(text, words) {
        let html = escape(text);
        for (const word of words) {
            const pattern = new RegExp("(" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
            html = html.replace(pattern, "<mark>$1</mark>");
        }
        return html;
    }

    function render() {
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scope === scope)));
        input.placeholder = scope === "standards" ? "Search standards" : "Search courses";
        if (!index) return;

        const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
        const items = index[scope];
        const limit = 200;
        const matches = [];
        for (const item of items) {
            const haystack = (item.w + " " + (item.x || "")).toLowerCase();
            if (words.every((w) => haystack.includes(w))) {
                matches.push(item);
                if (matches.length === limit) break;
            }
        }

        if (!words.length && scope === "standards") {
            count.textContent = "Type a word or phrase, like “fractions” or “Grade 3 3.A”.";
            list.innerHTML = "";
            return;
        }
        count.textContent = matches.length === limit
            ? `First ${limit} results`
            : `${matches.length} ${matches.length === 1 ? "result" : "results"}`;
        list.innerHTML = matches.map((item) => {
            const note = item.y ? `<span class="text">Implementation in ${escape(item.y)}</span>` : "";
            const text = item.x ? `<span class="text">${mark(item.x, words)}</span>` : "";
            return `<li><a href="${item.u}"><span class="where">${mark(item.w, words)}</span>${text}${note}</a></li>`;
        }).join("");
    }

    function remember() {
        const next = new URLSearchParams();
        if (input.value) next.set("q", input.value);
        if (scope === "standards") next.set("in", "standards");
        history.replaceState(null, "", next.toString() ? "?" + next : location.pathname);
    }

    input.addEventListener("input", () => { render(); remember(); });
    buttons.forEach((b) => b.addEventListener("click", () => {
        scope = b.dataset.scope;
        render();
        remember();
        input.focus();
    }));

    count.textContent = "Loading…";
    fetch("/search.json")
        .then((r) => r.json())
        .then((data) => { index = data; render(); })
        .catch(() => { count.textContent = "Search couldn't load. Check your connection and try again."; });
    render();
}
