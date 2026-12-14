"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const value = id => Number($("#" + id).value);
const integer = n => n.toLocaleString("en-US");
const percent = n => Math.round(n * 100) + "%";
const compact = n => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

function slider(id, format, update) {
  const input = $("#" + id);
  const output = $('output[for="' + id + '"]');
  function refresh() {
    const n = value(id);
    output.textContent = format(n);
    input.setAttribute("aria-valuetext", output.textContent);
    input.style.setProperty("--progress", (100 * (n - input.min) / (input.max - input.min)) + "%");
  }
  input.addEventListener("input", () => { refresh(); update(); });
  refresh();
}

function choices(selector, change) {
  const buttons = $$(selector);
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      buttons.forEach(b => b.setAttribute("aria-pressed", b === button));
      change(index);
    });
  });
  change(0);
}

// A compact menu replaces the row of links at narrow widths.
const menu = $(".menu-button");
const links = $$("#sections a");
const destinations = links.map(link => $(link.hash)).filter(Boolean);

function setMenu(open) {
  menu.setAttribute("aria-expanded", open);
  $(".menu-button use").setAttribute("href", open ? "#close" : "#menu");
  $("#sections").classList.toggle("open", open);
}

menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
$(".masthead").addEventListener("focusout", event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});

function highlightSection() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const index = bottom ? links.length - 1 :
    Math.max(0, destinations.findLastIndex(section => section.getBoundingClientRect().top <= 118));
  if (links[index].hasAttribute("aria-current")) return;
  links.forEach(link => link.removeAttribute("aria-current"));
  links[index].setAttribute("aria-current", "location");
}

window.addEventListener("scroll", highlightSection, { passive: true });
window.addEventListener("resize", highlightSection);
const dialog = $("dialog");
$$(".hero-figure").forEach(figure => {
  figure.querySelector(".expand").addEventListener("click", () => {
    const source = figure.querySelector(".recognition");
    const large = $("dialog svg.recognition");
    large.setAttribute("viewBox", source.getAttribute("viewBox"));
    large.setAttribute("aria-label", source.querySelector("desc").textContent);
    large.replaceChildren(source.lastElementChild.cloneNode(true));
    dialog.showModal();
  });
});
$("dialog button").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", e => {
  if (e.target === dialog) dialog.close();
});

// The free-form string toy is independent of the fixed genome in the anchor exercise.
const partner = { A: "T", T: "A", C: "G", G: "C" };
const sequence = $("#sequence");
let showMismatch = false;
const presets = $$("#presets button");
const tiles = $("#strands");

function base(letter) {
  return '<span class="base ' + letter.toLowerCase() + '">' + letter + '</span>';
}

function stat(label, number, note = "") {
  return '<div><span>' + label + '</span><strong>' + number + '</strong>' +
    (note ? '<small>' + note + '</small>' : '') + '</div>';
}

function drawPairs() {
  const word = sequence.value;
  const length = word.length;
  const miss = showMismatch;
  const problem = /[^ACGT]/.test(word) ? "Only A, C, G and T work here. Remove spaces and other characters." :
    length < 6 ? "Add " + (6 - length) + " more " + (length === 5 ? "letter" : "letters") + " to start pairing." :
    length > 24 ? "Shorten your example to 24 letters or fewer." : "";
  $("#count").textContent = length + " / 24";
  sequence.setAttribute("aria-invalid", Boolean(problem));
  $("#error").textContent = problem;
  presets.forEach(button => button.setAttribute("aria-pressed",
    button.dataset.word === word && Boolean(button.dataset.miss) === miss));
  $("#pair-status").classList.toggle("caution", miss || Boolean(problem));

  if (problem) {
    $("#pair-status").textContent = "Check input";
    tiles.textContent = "The paired letters will appear here.";
    tiles.setAttribute("aria-label", tiles.textContent);
    $("#pair-stats").textContent = "";
    return;
  }

  const other = [...word].map(letter => partner[letter]);
  if (miss) other[2] = word[2];
  let bonds = 0;
  let gc = 0;
  const columns = [...word].map((letter, i) => {
    const strong = letter === "G" || letter === "C";
    const pairs = other[i] === partner[letter];
    if (strong) gc++;
    if (pairs) bonds += strong ? 3 : 2;
    const lines = pairs ? '<i class="bonds ' + (strong ? "three" : "two") + '"></i>' :
      '<svg class="icon" aria-hidden="true"><use href="#close"/></svg>';
    return '<div class="column' + (pairs ? "" : " broken") + '">' +
      base(letter) + lines + base(other[i]) + '</div>';
  });

  // Break long words into balanced rows, keeping each pair together.
  const available = Math.max(4, Math.floor((tiles.clientWidth - 46) / 30));
  const perLine = Math.ceil(length / Math.ceil(length / available));
  let rows = "";
  for (let i = 0; i < length; i += perLine) {
    const begin = i === 0;
    const end = i + perLine >= length;
    rows += '<div class="strand-row"><div class="ends">' + (begin ? "5′<br>3′" : "⋯<br>⋯") +
      '</div>' + columns.slice(i, i + perLine).join("") + '<div class="ends">' +
      (end ? "3′<br>5′" : "⋯<br>⋯") + '</div></div>';
  }
  tiles.innerHTML = rows;
  tiles.setAttribute("aria-label", "Top, 5 prime to 3 prime: " + [...word].join(" ") +
    ". Bottom, 3 prime to 5 prime: " + other.join(" ") + (miss ? ". Mismatch at position three." : "."));
  $("#pair-status").textContent = miss ? "1 mismatch" : "Perfect match";
  $("#pair-stats").innerHTML = stat("H-bonds", bonds) + stat("GC content", percent(gc / length)) +
    stat("Toy stability", percent(bonds / (3 * length)));
}

sequence.addEventListener("input", () => {
  showMismatch = false;
  const start = sequence.selectionStart;
  const end = sequence.selectionEnd;
  sequence.value = sequence.value.replace(/[a-z]/g, c => c.toUpperCase());
  sequence.setSelectionRange(start, end);
  drawPairs();
});

presets.forEach(button => button.addEventListener("click", () => {
  sequence.value = button.dataset.word;
  showMismatch = Boolean(button.dataset.miss);
  drawPairs();
}));
let pairWidth = 0;
new ResizeObserver(() => {
  if (tiles.clientWidth !== pairWidth) {
    pairWidth = tiles.clientWidth;
    drawPairs();
  }
}).observe(tiles);
drawPairs();

// Each frame is self-contained; jumping, reversing or pausing needs no animation clock.
const steps = [
  ["Set the edit point", "CRISPR cuts the cell’s DNA, not the circular template.", "The cut could be missing or in the wrong place."],
  ["Expose the letters", "Repair leaves one DNA strand exposed on each side of the break.", "The ends could rejoin without using the template."],
  ["Match the anchors", "The circle is already a single strand, so its exposed letters can pair with the flanks.", "Mismatched letters could keep the circle from docking."],
  ["Copy the instruction", "Copying machinery reads the closed loop like a sentence on a bracelet, without cutting the bracelet.", "Copying could stop partway through."],
  ["Complete the repair", "The cell seals a copy of the new gene into its chromosome.", "The inserted copy could contain an error."],
  ["Keep the copy", "The circle can disappear while the integrated instructions remain.", "A temporary signal could be mistaken for a lasting change."],
  ["Build a sensor", "The T cell uses the new instructions to make a receptor on its surface.", "The receptor might not reach the surface."],
  ["Recognize the target", "The sensor recognizes a two-part badge on the cancer cell.", "The target may be absent, or recognition may not lead to killing."]
];
let currentStep = 0;
let timer = null;
const jumpButtons = steps.map(([name], n) => {
  const button = document.createElement("button");
  button.setAttribute("aria-label", "Step " + (n + 1) + ": " + name);
  button.addEventListener("click", () => seek(n));
  $("#step-buttons").append(button);
  return button;
});

function stepArt(n) {
  if (n === 7) return `
    <circle cx="265" cy="210" r="118" fill="#cfeee8" stroke="#52b9aa" stroke-width="8"/>
    <use href="#receptor" transform="translate(57 -123) scale(.65)"/>
    <path d="M309 30h39" stroke="#536973"/><text x="355" y="35">New receptor</text>
    <text x="265" y="144" text-anchor="middle">T cell</text>`;
  if (n === 8) return `
    <use href="#contact" transform="translate(118 0) scale(.46)"/>
    <text x="16" y="26" fill="#a33b2d">Cancer cell</text><text x="58" y="165" fill="#08675f">T cell</text>
    <path d="M292 77l26-18h46M292 105l26 15h46" stroke="#536973" fill="none"/>
    <text x="370" y="64">Badge</text><text x="370" y="125">Receptor</text>`;

  const integrated = n >= 5;
  const exposed = n >= 2 && !integrated;
  const centerY = n === 3 || n === 4 ? 89 : 63;
  const loop = `<g transform="translate(265 ${centerY})" class="${n === 6 ? "depart" : ""}">
      <circle r="39" fill="none" stroke="#bacccd" stroke-width="7"/>
      <path d="M-39 0a39 39 0 0 0 25 36" stroke="#168b80" stroke-width="8" fill="none"/>
      <path d="M39 0a39 39 0 0 1-25 36" stroke="#347ca7" stroke-width="8" fill="none"/>
      <path d="M-14 36a39 39 0 0 0 28 0" stroke="#e59b20" stroke-width="8" fill="none"/>
      <text x="0" y="5" text-anchor="middle" font-size="14">Circle</text>
    </g>`;
  const chromosome = `
    <g fill="none" stroke-width="6" stroke-linecap="round">
      <path d="M52 133H${exposed ? 193 : 231}M52 150H231" stroke="#168b80"/>
      <path d="M299 133H478M${exposed ? 337 : 299} 150H478" stroke="#347ca7"/>
      <path d="M53 142H${exposed ? 194 : 233}M${exposed ? 337 : 300} 142H478"
        stroke="#90bdbf" stroke-linecap="butt" stroke-dasharray="3 8" stroke-width="12"/>
    </g>
    <text x="52" y="177">Cell DNA</text>`;
  const marks = [
    `<path d="M270 114l-13 25h14l-11 20" fill="none" stroke="#cf5c4c" stroke-width="4"/>
      <text x="307" y="116" fill="#af4635">Cut</text>`,
    `<path d="M124 92h49l41 49" stroke="#667b88" fill="none"/>
      <text x="39" y="83">Single strand</text>`,
    `<path d="M227 104l-27 39m33-29-18 29m88-39 20 24m-26-14 9 14" stroke="#546c78" stroke-dasharray="3 3" stroke-width="2"/>
      <text x="66" y="99">Letters pair</text><path d="M163 94h43" stroke="#546c78"/>`,
    `<path class="copy" d="M231 150h67" stroke="#ea9d24" stroke-width="7"/>
      <circle cx="265" cy="139" r="18" fill="#ffc863" fill-opacity=".4" stroke="#c58214" stroke-width="2"/>
      <path d="M286 141l47-47h30" fill="none" stroke="#546c78"/><text x="366" y="99">Copying</text>`,
    `<text x="310" y="114" fill="#8d5609">New gene</text>`,
    `<text x="318" y="66">Template fades</text><text x="314" y="114" fill="#8d5609">Copy remains</text>`
  ];
  return loop + chromosome + (integrated ? `
    <path d="M231 133h68m-68 17h68" stroke="#e59b20" stroke-width="7"/>
    <path d="M234 142h65" stroke="#e59b20" stroke-width="12" stroke-dasharray="3 8"/>` : "") + marks[n - 1];
}

function showStep() {
  const number = currentStep + 1;
  const blocked = !anchorsOK && currentStep === 2;
  const [title, body, risk] = blocked ? ["Patch rejected", "The anchor check failed, so this patch cannot be copied.",
    "At least one context letter has no partner. Fix it above or restore the matching anchors."] : steps[currentStep];
  $("#restore").hidden = !blocked;
  $("#step-number").textContent = "Step " + number + " / " + steps.length;
  $("#scene").innerHTML = blocked ? stepArt(2).replace("Single strand", "No match") : stepArt(number);
  $("#scene").setAttribute("aria-label", title);
  $("#story").innerHTML = '<h4>' + title + '</h4><p>' + body + '</p><p><strong>What could go wrong?</strong> ' + risk + '</p>';
  jumpButtons.forEach((button, i) => {
    button.disabled = !anchorsOK && i > 2;
    if (i === currentStep) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  $("#prev").disabled = currentStep === 0;
  $("#next").disabled = currentStep === steps.length - 1 || blocked;
  if ($("#next").disabled) pause();
}

function playButton(playing) {
  $("#playback use").setAttribute("href", playing ? "#pause" : "#play");
  $("#playback span").textContent = playing ? "Pause" : "Play";
  $("#scene").classList.toggle("playing", playing);
}

function pause() {
  clearInterval(timer);
  timer = null;
  playButton(false);
}

function seek(index) {
  pause();
  currentStep = index;
  showStep();
}

function play() {
  if ($("#next").disabled) seek(0);
  playButton(true);
  timer = setInterval(() => {
    currentStep++;
    showStep();
  }, 5600);
}

$("#playback").addEventListener("click", () => timer === null ? play() : pause());
$("#prev").addEventListener("click", () => seek(currentStep - 1));
$("#next").addEventListener("click", () => seek(currentStep + 1));
$("#watch").addEventListener("click", () => {
  seek(0);
  $("#animation").scrollIntoView({ block: "center" });
  $("#playback").focus({ preventScroll: true });
  play();
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
// The two input strings control both the patch preview and the player's copy gate.
let anchorsOK = true;
const anchors = [$("#prefix"), $("#suffix")];
const genomes = ["ATCGAT", "GCTAGC"];
const expected = genomes.map(word => [...word].map(base => partner[base]).join(""));

function checkAnchors() {
  let matches = 0;
  let invalid = false;
  const lights = anchors.map((input, side) => {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = input.value.replace(/[a-z]/g, c => c.toUpperCase());
    input.setSelectionRange(start, end);
    const bad = !/^[ACGT]{6}$/.test(input.value);
    invalid ||= bad;
    input.setAttribute("aria-invalid", bad);
    const signals = [...expected[side]].map((letter, i) => {
      if (letter !== input.value[i]) return '<i class="miss">×</i>';
      matches++;
      return '<i>✓</i>';
    });
    return "<span>" + signals.join("") + "</span>";
  });
  anchorsOK = matches === 12;
  $("#lights").innerHTML = lights.join("<span></span>");
  $("#mismatch").checked = !anchorsOK;
  $("#arm-score").textContent = percent(matches / 12);
  $("#miss-mark").style.display = anchorsOK ? "none" : "";
  $("#miss-mark").setAttribute("transform", anchors[0].value === expected[0] ? "translate(186 0)" : "");
  const result = $("#patch-result");
  result.classList.toggle("failed", !anchorsOK);
  result.innerHTML = "<b>" + matches + "/12 · " + (anchorsOK ? "Patch applied" : "Patch failed") +
    "</b><code>" + (anchorsOK ? "ATCGAT + SENSOR + GCTAGC" : "ATCGAT | GCTAGC") + "</code>" +
    (invalid ? "Enter six letters from A, C, G and T on each side." : "");
  seek(Math.min(currentStep, anchorsOK ? 7 : 2));
}
function setAnchors(wrong) {
  anchors[0].value = wrong ? "TACCTA" : expected[0];
  anchors[1].value = expected[1];
  checkAnchors();
}
anchors.forEach(input => input.addEventListener("input", checkAnchors));
$("#mismatch").addEventListener("change", event => setAnchors(event.target.checked));
$("#restore").addEventListener("click", () => {
  setAnchors(false);
  $("#next").focus();
});
checkAnchors();

choices("#sensor .segments button", wrong => {
  $(".sensor-figure").classList.toggle("wrong", Boolean(wrong));
  $("#event").textContent = wrong ? "Wrong badge → no CD3 signal → target stays." :
    "Gene → sensor → badge match → CD3 signal → toy kill.";
  $("#event").classList.toggle("failed", Boolean(wrong));
});

// Distances are in nm. Never give a sub-pixel bar a false minimum length.
const sizes = [
  ["DNA base-pair rise", "0.34 nm", 0.34],
  ["Helix width", "~2 nm", 2],
  ["Membrane", "~4–5 nm", 4.5],
  ["Peptide in MHC-I", "8–11 aa", null],
  ["MHC-I height", "~7 nm", 7],
  ["TCR height", "~8 nm", 8],
  ["Ribosome", "~20–30 nm", 25],
  ["Virus (example)", "~100 nm", 100],
  ["T cell", "~7–10 µm", 8500],
  ["Cancer cell", "~15–20 µm", 17500],
  ["Hair width", "~70 µm", 70000]
];

function drawLadder(linear) {
  $("#axis").textContent = linear ? "Linear · 0–70 µm" : "Log · 0.1 nm–70 µm";
  $("#scale-note").textContent = linear ?
    "True linear scale. Even a receptor is smaller than a pixel next to a hair or cell. Tiny bars may disappear." :
    "Readable, not to scale. Each equal step along the log bars is a tenfold increase in length.";
  $("#sizes-body").innerHTML = sizes.map(([name, label, nm]) => {
    const fraction = linear ? nm / 70000 : Math.log10(nm / 0.1) / Math.log10(70000 / 0.1);
    const color = nm === 17500 ? "#e97662" : nm >= 70000 ? "#7f9199" : nm >= 1000 ? "#0e8379" : "#438aac";
    const bar = nm === null ? '<span class="fine">Count only</span>' :
      `<svg width="100%" height="8" aria-hidden="true">
        <rect width="100%" height="8" fill="#eef1f0"/>
        <rect width="${fraction * 100}%" height="8" fill="${color}"/>
      </svg>`;
    return '<tr><th>' + name + '</th><td>' + label + '</td><td>' + bar + '</td></tr>';
  }).join("");
}
choices(".sizes-grid .segments button", drawLadder);

function drawContour() {
  const kb = value("kb");
  const min = kb * 0.34;
  const max = kb * 0.6;
  const range = compact(min) + "–" + compact(max) + " µm";
  $("#contour").textContent = range;
  $("#compared").textContent = percent(min / 8) + " to " + percent(max / 8) + " of this T cell’s diameter.";
  const plot = $("#contour-plot");
  plot.setAttribute("aria-label", "Contour: " + range + ". Example T-cell diameter: 8 µm.");
  plot.innerHTML = `
    <text x="0" y="22">Strand contour</text><text x="354" y="22" text-anchor="end">Range</text>
    <rect y="33" width="${354 * max / 8}" height="12" rx="3" fill="#ffe1a9"/>
    <rect y="33" width="${354 * min / 8}" height="12" rx="3" fill="#dfa02c"/>
    <text x="0" y="76">T cell</text><text x="354" y="76" text-anchor="end">8 µm</text>
    <rect y="87" width="354" height="12" rx="3" fill="#128679"/>`;
  const arm = value("arm-size");
  const inside = kb * 1000 - 2 * arm;
  $("#arm-size-note").textContent = "Illustrative design variable. " + (inside > 0
    ? "Two matching regions of " + integer(arm) + " bases each leave " + integer(inside) + " bases in the toy circle."
    : "Two arms this long would leave no room for an instruction in the selected circle.");
}
slider("kb", n => n + " kb", drawContour);
slider("arm-size", n => integer(n) + " bp", drawContour);
drawContour();

function drawWords() {
  const selected = value("word-length");
  let rows = "";
  for (let n = 5; n <= 12; n++) {
    const N = 4 ** n;
    const all = integer(Math.round(N * Math.log(N)));
    if (n === selected) {
      $("#library-summary").textContent = integer(N) + " expected draws for a particular " + n +
        "-letter word; about " + all + " for all of them.";
    }
    rows += `<tr${selected === n ? ' class="selected" aria-current="true"' : ""}>
      <th>${n}</th><td>${integer(N)}</td><td>${2 * n}</td><td>${all}</td></tr>`;
  }
  $("#words-body").innerHTML = rows;
}
slider("word-length", n => n + " letters", drawWords);
drawWords();

const stages = [
  ["List the variants", "Computational", "A toy alphabet and word length.", "A list of distinct variant IDs.", "An omitted word or duplicate ID.", "Does the count agree with the design?"],
  ["Make circular DNA (synthesis)", "Buy / make · toy only", "Reviewed construct records.", "A mock group (batch) linked to each design.", "A label points to the wrong design.", "Can each batch be traced to its approved record?"],
  ["Patch T cells (engineering)", "Wet · concept only", "A template and a T-cell group.", "Cells that may carry the new instruction.", "A temporary sensor mistaken for a lasting patch.", "Is the intended DNA change supported by evidence?"],
  ["Test for recognition", "Wet · concept only", "Cancer cells, T cells and their environment.", "Assertion values for test and comparison groups.", "Background cell loss mimics recognition.", "Is the response specific to the target?"],
  ["Measure and validate", "Evidence review", "Readouts, null tests and independent repeats.", "An estimated difference and its uncertainty.", "A difference between batches looks like a patch effect.", "Does the conclusion hold across independent groups?"],
  ["Redesign the list", "Human review", "Validated observations, failures and open questions.", "A revised list and a reason for each change.", "The next list repeats a bias in the data.", "Has a person reviewed the evidence and gaps?"]
];
choices(".cycle button", index => {
  const [name, type, ...values] = stages[index];
  const facts = ["Input", "Output", "Failure mode", "Gate check"].map((item, i) =>
    "<dt>" + item + "</dt><dd>" + values[i] + "</dd>").join("");
  $("#handoff").innerHTML = '<div class="eyebrow">' + type + '</div><h3>' + name + '</h3><dl>' + facts + '</dl>';
});

// Seeded classroom arithmetic only. Arm and donor are batch labels, not dose-response inputs.
function randomStream(seed) {
  // Mulberry32: a deterministic 32-bit stream in [0, 1).
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function chance(p) {
  if (p > 0 && p < 0.005) return "&lt;1%";
  if (p > 0.995 && p < 1) return "&gt;99%";
  return percent(p);
}

function spread(values) {
  return chance(Math.min(...values)) + " – " + chance(Math.max(...values));
}

function response(rate, x) {
  return -Math.expm1(-rate * x);
}

function drawCurve(rate, sampleRates, ratio) {
  const plot = $("#curve");
  const sx = x => 54 + 46 * x;
  const sy = y => 228 - 208 * y;
  const floor = Math.min(...sampleRates);
  const ceiling = Math.max(...sampleRates);
  const points = r => Array.from({ length: 101 }, (_, i) =>
    sx(i / 10).toFixed(2) + "," + sy(response(r, i / 10)).toFixed(2));
  let axes = "";
  for (let tick = 0; tick <= 100; tick += 25) {
    const y = sy(tick / 100);
    axes += `<path d="M54 ${y}H514" stroke="#d7e2e1"/>
      <text x="44" y="${y + 5}" text-anchor="end">${tick}%</text>`;
  }
  for (let x = 0; x <= 10; x += 2) {
    axes += `<text x="${sx(x)}" y="249" text-anchor="middle">${x}</text>`;
  }
  plot.innerHTML = `
    ${axes}
    <text x="284" y="277" text-anchor="middle">Attacker : target ratio (E:T)</text>
    <polygon points="${points(ceiling).concat(points(floor).reverse()).join(" ")}" fill="#beebe2"/>
    <polyline points="${points(rate).join(" ")}" fill="none" stroke="#04766f" stroke-width="3.6"/>
    <path d="M${sx(ratio)} 20V228" stroke="#ae6507" stroke-width="1.8" stroke-dasharray="4 4"/>
    <circle cx="${sx(ratio)}" cy="${sy(response(rate, ratio))}" r="6.5" stroke="#fff" stroke-width="2" fill="#c17409"/>`;
  plot.setAttribute("aria-label", "Reference response versus attacker to target ratio. " +
    [0, 2, 4, 6, 8, 10].map(x => x + " to 1: " + percent(response(rate, x))).join("; ") +
    ". Selected ratio " + ratio + " to 1. Band covers the full range of " + sampleRates.length + " toy repeats.");
}

function simulate() {
  const valid = $("#seed").value !== "" && $("#seed").validity.valid;
  $("#seed").setAttribute("aria-invalid", !valid);
  $("#seed-error").textContent = valid ? "" : "Use a whole number from 0 to 999999. Showing seed 0 for now.";
  const batch = value("arm") / 50 * 1000000 + value("donor") * 32000000;
  const random = randomStream(batch + (valid ? value("seed") : 0));
  const e = value("edit") / 100;
  const contact = value("expression") / 100 * value("density") / 100;
  const rate = e * contact;
  const ratio = value("ratio");
  const size = 2 ** value("lib");
  // Use log1p/expm1 to keep small tail probabilities accurate.
  const hit = y => -Math.expm1(size * Math.log1p(-y / 4096));
  const edited = [], rates = [];
  for (let i = 0; i < value("reps"); i++) {
    const sample = e + 0.6 * Math.min(e, 1 - e) * (2 * random() - 1);
    edited.push(sample);
    rates.push(sample * contact * (0.75 + random() / 2));
  }
  const proxy = response(rate, ratio);
  const samples = rates.map(r => response(r, ratio));
  $("#results").innerHTML =
    stat("Edit success", chance(e), spread(edited)) +
    stat("Proxy at " + ratio + ":1", chance(proxy), spread(samples)) +
    stat("P(≥1 hit)", chance(hit(proxy)), spread(samples.map(hit)));
  drawCurve(rate, rates, ratio);
}

const formats = {
  lib: n => integer(2 ** n),
  arm: n => integer(n) + " bp",
  donor: n => n + " rel. units",
  edit: n => n + "%",
  expression: n => n + "%",
  density: n => n + " / 100",
  ratio: n => n + " : 1",
  reps: n => String(n)
};
for (const [id, format] of Object.entries(formats)) slider(id, format, simulate);
$("#seed").addEventListener("input", simulate);
$("#reseed").addEventListener("click", () => {
  const seed = Number.isInteger(value("seed")) && $("#seed").validity.valid ? value("seed") : 0;
  $("#seed").value = (seed + 1 + Math.floor(Math.random() * 999999)) % 1000000;
  simulate();
});
simulate();

function drawRuns() {
  const factors = value("factors");
  const levels = value("levels");
  const reps = value("repeats");
  const combinations = levels ** factors;
  const total = combinations * reps;
  const subset = total / levels;
  $("#run-count").innerHTML = `<b>${levels}<sup>${factors}</sup> = ${combinations} combinations</b> × ${reps} repeats. The fraction saves ${total - subset} runs.`;
  $("#run-bars").innerHTML = `
    <text y="18">Full factorial</text><text x="450" y="18" text-anchor="end">${total} runs</text>
    <rect y="27" width="450" height="13" rx="4" fill="#10847a"/>
    <text y="70">Fractional factorial</text><text x="450" y="70" text-anchor="end">${subset} runs</text>
    <rect y="79" width="${450 / levels}" height="13" rx="4" fill="#dc9527"/>`;
  $("#run-bars").setAttribute("aria-label", total + " runs in a full factorial, compared with " + subset + " in a fraction.");
}
$$(".doe select").forEach(select => select.addEventListener("change", drawRuns));
drawRuns();

choices(".records button", index => {
  $$(".records pre").forEach((pre, i) => { pre.hidden = i !== index; });
});
highlightSection();

$$(".predict button").forEach((button, index) => {
  button.addEventListener("click", () => {
    $(".predict p").textContent = (index ? "Try GC-rich. " : "Right. ") +
      "G–C has three links versus two for A–T. Can you explain why the score rises?";
    presets[index + 1].click();
  });
});
