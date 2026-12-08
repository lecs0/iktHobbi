import { leMans2026 } from "./le_mans_2026.js";

const $ = selector => document.querySelector(selector);
const labels = { HYPERCAR: "Hypercar", LMP2: "LMP2", LMGT3: "LMGT3" };
const entries = Object.entries(leMans2026.classes).flatMap(([classKey, cars]) =>
    cars.map(car => ({ ...car, classKey }))
);
const entryGrid = $("#entries");
const resultsBody = $("#results");
const pointsRoot = $("#points-tables");
const entryCount = $("#entry-count");
const search = $("#entry-search");
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const normalize = value => String(value ?? "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase();
const display = value => value == null ? "—" : escape(value);

function filteredEntries() {
    const activeClass = $(".lm-filter.is-active").dataset.class;
    const query = normalize(search.value.trim());

    return entries.filter(entry => {
        const searchable = [
            entry.number, entry.team, entry.manufacturer, entry.car.model,
            ...entry.drivers.map(driver => driver.name)
        ].map(normalize).join(" ");
        return (activeClass === "ALL" || entry.classKey === activeClass)
            && (!query || searchable.includes(query));
    });
}

function renderEntry(entry) {
    const image = new URL(entry.car.image_url, import.meta.url);
    const drivers = entry.drivers.map(driver => {
        const portrait = driver.image_url
            ? `<img src="${escape(driver.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
            : '<span class="lm-avatar-placeholder" aria-label="Portrait unavailable"></span>';
        return `<div class="lm-driver">${portrait}<span class="lm-driver-name">${escape(driver.name)}</span></div>`;
    }).join("");

    return `<article class="lm-entry-card">
        <div class="lm-card-top"><span class="lm-class-label">${labels[entry.classKey]}</span><span class="lm-number">#${escape(entry.number)}</span></div>
        <p class="lm-team">${escape(entry.team)}</p>
        <p class="lm-model">${escape(entry.car.model)}</p>
        <div class="lm-livery"><img src="${image.href}" alt="#${escape(entry.number)} ${escape(entry.car.model)}" loading="lazy"></div>
        <div class="lm-entry-meta">
            <span class="lm-manufacturer">
                ${entry.manufacturer_logo_url ? `<img src="${escape(entry.manufacturer_logo_url)}" alt="" loading="lazy">` : ""}
                <span>${escape(entry.manufacturer)}</span>
            </span>
            <span>${entry.drivers.length} drivers</span>
        </div>
        <div class="lm-drivers">${drivers}</div>
    </article>`;
}

function renderEntries() {
    const visible = filteredEntries();
    const driverCount = visible.reduce((count, entry) => count + entry.drivers.length, 0);
    entryGrid.innerHTML = visible.length
        ? visible.map(renderEntry).join("")
        : '<p class="lm-empty">No entries match this search. Try another term.</p>';
    entryCount.textContent = `Showing ${visible.length} of ${entries.length} entries · ${driverCount} driver slots`;
}

function renderResults() {
    const sorted = filteredEntries().slice().sort((a, b) => {
        const aClassified = a.result.status === "classified";
        const bClassified = b.result.status === "classified";
        if (aClassified !== bClassified) return aClassified ? -1 : 1;
        return (a.result.overall_position ?? Infinity) - (b.result.overall_position ?? Infinity);
    });

    resultsBody.innerHTML = sorted.map(entry => {
        const result = entry.result;
        return `<tr class="${result.status === "classified" ? "" : "lm-result-retired"}">
            <td class="lm-result-position">${display(result.overall_position)}</td>
            <td>${labels[entry.classKey]} ${display(result.class_position)}</td>
            <td class="lm-result-car">#${escape(entry.number)} · ${escape(entry.team)}</td>
            <td>${escape(result.status)}</td><td>${display(result.laps)}</td>
            <td>${display(result.total_time)}</td><td>${display(result.best_lap)}</td>
            <td>${display(result.pit_stops)}</td>
        </tr>`;
    }).join("");
}

function renderPointsTable(title, rows, labelField) {
    const body = rows.map(row => {
        const label = labelField === "number" ? `#${row.number}` : row[labelField] || `#${row.number}`;
        const details = [
            row.number && labelField !== "number" ? `#${row.number}` : "",
            row.drivers?.join(" · ") || ""
        ].filter(Boolean).map(text => `<small>${escape(text)}</small>`).join("");
        return `<tr><td><strong>${escape(label)}</strong>${details}</td>
            <td class="lm-point-value">${escape(row.race_points)}</td>
            <td class="lm-point-value">${escape(row.bonus_points)}</td></tr>`;
    }).join("");

    return `<section class="lm-points-group" aria-label="${escape(title)}">
        <h3>${escape(title)}</h3><div class="lm-table-wrap"><table class="lm-table">
            <thead><tr><th>Entry</th><th>Race points</th><th>Pole bonus</th></tr></thead>
            <tbody>${body}</tbody>
        </table></div>
    </section>`;
}

function renderPoints() {
    const points = leMans2026.wec_points;
    pointsRoot.innerHTML = [
        renderPointsTable("Hypercar manufacturers", points.hypercar_manufacturers, "manufacturer"),
        renderPointsTable("Hypercar drivers", points.hypercar_drivers, "number"),
        renderPointsTable("LMGT3 teams", points.lmgt3_teams, "team"),
        renderPointsTable("LMGT3 drivers", points.lmgt3_drivers, "number")
    ].join("");
}

function renderSources() {
    const sources = [
        ["Official Le Mans entry guide", leMans2026.source_entry_guide],
        ["Final race classification", leMans2026.source_race_classification],
        ["Official WEC points", leMans2026.source_wec_points]
    ];
    $("#source-links").innerHTML = sources.map(([label, url]) =>
        `<a class="lm-source-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
    ).join("");
}

function setActive(button, selector) {
    document.querySelectorAll(selector).forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
    });
}

document.querySelectorAll(".lm-filter").forEach(button => button.addEventListener("click", () => {
    setActive(button, ".lm-filter");
    renderEntries();
    renderResults();
}));

document.querySelectorAll(".lm-view-tab").forEach(button => button.addEventListener("click", () => {
    setActive(button, ".lm-view-tab");
    document.querySelectorAll(".lm-view").forEach(panel => {
        panel.hidden = panel.dataset.panel !== button.dataset.view;
    });
}));

search.addEventListener("input", () => {
    renderEntries();
    renderResults();
});

renderEntries();
renderResults();
renderPoints();
renderSources();
