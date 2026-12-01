(() => {
  "use strict";

  const lessons = window.atlasLessons ||= {};
  const stockedItems = [
    { name: "Jedzenie", item: "Banan", count: 8, place: "Pod pokładem" },
    { name: "Deski", item: "Deska", count: 6, place: "U stóp schodów" },
    { name: "Kule", item: "Kula", count: 10, place: "Na pokładzie" }
  ];
  const requiredItems = [1, 2];
  const clamp = value => Math.max(0, Math.min(1, value));
  function ease(value) {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  }

  // Original spot illustrations. The same object is picked up and carried on to the station.
  const items = [
    `<path d="M-23-8Q-21-1-12 3Q4 10 18-7L21-14 25-15 24-7Q13 17-5 16Q-19 16-25 2L-27-6Z" fill="#dfaa39" stroke="#593b22" stroke-width="2"/>
     <path d="M-24-5Q-13 13 3 9Q14 5 21-7Q10 1 4 2Q-8 7-20-4Z" fill="#ffdf62"/><path d="M-20 1Q-9 12 4 9" fill="none" stroke="#ad782c" stroke-width="1.5"/><path d="m20-12 2-7 5 1-3 7Z" fill="#6c602c"/>`,
    `<g transform="rotate(-20)"><path d="m-30-8 11 1 3-2 19 1 24-1-1 6 4 1-3 9-30-1-24 2-4-3 2-4-3-1Z" fill="#b07949" stroke="#4f392c" stroke-width="2"/>
     <path d="m-28-7 12 1 4-2 27 1 12-1-3 4-47 3Z" fill="#e6b778"/><path d="m-25 3 17-2 18 2 14-1M-19-3l11 1 5-1" fill="none" stroke="#795236" stroke-width="1.4"/><path d="m11 1 7-2 4 2-8 1Z" fill="#825634"/></g>`,
    `<circle r="17" fill="url(#port-iron)" stroke="#172525" stroke-width="2"/><path d="M-16-2Q-11-18 2-15Q14-13 16-2Q10 11-2 10Q-13 8-16-2Z" fill="#596e64" opacity=".16"/><path d="M-12-5Q-9-13 0-13Q5-12 8-9Q-2-9-6-4Z" fill="#c4c6a9" opacity=".55"/><path d="M8 11Q12 10 15 6" fill="none" stroke="#9b9d7e" stroke-width="1.4"/>`
  ];
  const reachingHand = index => `<path d="m12 6 19 2 21 9 28 45-25 13-27-34L9 30-7 24-15 12-10 8l13 7 6-1-14-12 4-5Z" fill="url(#port-skin-${index})" stroke="#382e26" stroke-width="2.3"/>
    <path d="m-10 10 14 8 11 1-6-6 10 4 13 3 10 10-10 9-13-8-12-3-12-6Z" fill="#c68c5e"/>
    <path d="m-1 22 9 4m3-5 7 3" fill="none" stroke="#8c553a" stroke-linecap="round" stroke-width="1.6"/>
    <path d="m31 29 13-11 13 12-15 17-13-8Z" fill="#d5bb91" stroke="#463c31" stroke-width="2"/><path d="m47 23 10-3 43 56-32 19-30-49Z" fill="#23524e" stroke="#263c35" stroke-width="2"/>
    <path d="m48 28 7-4 24 31-13-11Z" fill="#578078"/>`;

  function supplyIllustration(index) {
    const supply = stockedItems[index];
    return `<div class="port-supply"><div class="port-supply-view">
      <div class="port-painted-scene" style="--position:${index * 50}%"></div>
      <svg class="port-reach" viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="port-skin-${index}" x2=".5" y2="1"><stop stop-color="#edba85"/><stop offset=".46" stop-color="#b5794e"/><stop offset="1" stop-color="#745036"/></linearGradient>${index === 2 ? `<radialGradient id="port-iron" cx="33%" cy="24%" r="75%"><stop stop-color="#9ba99c"/><stop offset=".24" stop-color="#627675"/><stop offset=".68" stop-color="#354947"/><stop offset="1" stop-color="#1b2a2a"/></radialGradient>` : ""}</defs><g data-hand opacity="0">${reachingHand(index)}<g data-item opacity="0">${items[index]}</g>
      <path d="m-8 9 5-2 10 6q6 1 6 6l-7-1-7-2-9-5Z" fill="#d9a176" stroke="#775137" stroke-width="1.6"/></g></svg>
      </div><div class="port-supply-label"><div><strong>${supply.name}</strong> <b>× ${supply.count}</b></div><small>${supply.place}</small></div></div>`;
  }
  const stockFeedback = [
    ["Owoc przywraca zdrowie. Przy przecieku zabraknie ci deski, więc czeka cię drugi kurs do beczek, a woda wciąż napływa.", "W kieszeni masz deskę. Możesz od razu przyłożyć ją do dziury i rozpocząć naprawę.", "Kula przyda się przy dziale. Przy dziurze w kadłubie trzeba będzie zawrócić po deskę."],
    ["Owoc pomoże po utracie zdrowia. Przy pustym dziale musisz jednak wrócić po kulę, a rywal w tym czasie płynie dalej.", "Deska umożliwi naprawę kadłuba. Przy pustym dziale czeka cię jeszcze jeden kurs do beczki z kulami.", "Kula jest pod ręką. Możesz od razu załadować puste działo, póki rywal jest przy burcie."]
  ];
  const supplyViews = new WeakMap();
  function renderStore(board, { variant, choice, step }) {
    let view = supplyViews.get(board);
    if (!view) {
      board.innerHTML = `<div class="port-store"><div class="port-shelves">${stockedItems.map((_, i) => supplyIllustration(i)).join("")}</div>
        <div class="port-inventory"><p><span>W kieszeni</span><strong data-pocket></strong></p><p><span>Twoje stanowisko</span><strong data-station></strong></p></div></div>`;
      view = {
        shelves: [...board.querySelectorAll(".port-supply")].map(element => ({ element, count: element.querySelector("b"), hand: element.querySelector("[data-hand]"), item: element.querySelector("[data-item]") })),
        pocket: board.querySelector("[data-pocket]"), station: board.querySelector("[data-station]")
      };
      supplyViews.set(board, view);
    }
    const taken = choice !== null && step >= 1;
    view.shelves.forEach((shelf, index) => {
      shelf.element.classList.toggle("port-picked", index === choice);
      shelf.count.textContent = "× " + (stockedItems[index].count - Number(taken && index === choice));
      if (index !== choice) shelf.hand.setAttribute("opacity", "0");
    });
    view.pocket.textContent = taken ? stockedItems[choice].item + " × 1" : "Pusto";
    view.station.textContent = variant === 0 ? "Przy przecieku" : "Przy dziale";
  }
  function moveHand(board, { choice, progress }) {
    if (choice === null) return;
    const shelf = supplyViews.get(board).shelves[choice];
    const reach = ease(progress), lift = ease(progress - 1);
    const x = 183 - 80 * reach + 20 * lift;
    const y = 225 - 102 * reach + 42 * lift - 27 * Math.sin(Math.PI * lift);
    const size = .66 + .14 * reach + .29 * lift;
    shelf.hand.setAttribute("opacity", String(ease(progress * 3)));
    shelf.hand.setAttribute("transform", `translate(${x} ${y}) rotate(${-16 + reach * 9 + lift * 9}) scale(${size})`);
    shelf.item.setAttribute("opacity", String(ease((progress - .88) / .16)));
  }
  lessons.zapasy = {
    question: "Do której beczki podejdziesz przed zmianą stanowiska?",
    choices: ["Weź owoc", "Weź deskę", "Weź kulę"],
    variants: [
      { label: "Naprawa kadłuba", situation: "Masz pełne zdrowie i puste kieszenie. Woda jest nisko, w kadłubie została jedna dziura. Po drodze do niej zdążysz sięgnąć do jednej beczki." },
      { label: "Zmiana przy dziale", situation: "Masz pełne zdrowie i puste kieszenie. Przejmujesz nienaładowane działo, a rywal jest przy burcie. Po drodze zdążysz sięgnąć do jednej beczki." }
    ],
    frames: ["Przy beczkach", "Zabranie zapasu", "Gotowość na stanowisku"],
    stageDuration: 1050,
    render: renderStore,
    animate: moveHand,
    caption(variant, choice, step) {
      if (choice === null || step === 0) return "Masz puste kieszenie. W beczkach jest 8 owoców, 6 desek i 10 kul. Jedzenie i drewno znajdziesz pod pokładem, kule na pokładzie przy lewej burcie.";
      if (step === 1) return `W kieszeni jest ${stockedItems[choice].item.toLowerCase()}. Liczba zapasów w wybranej beczce spadła z ${stockedItems[choice].count} do ${stockedItems[choice].count - 1}.`;
      if (choice !== requiredItems[variant]) return `Masz przy sobie ${["banana", "deskę", "kulę"][choice]}. Czeka cię drugi kurs do beczki ${variant === 0 ? "z deskami" : "z kulami"}.`;
      return variant === 0 ? "Masz przy sobie deskę. Możesz zacząć naprawę dziury w kadłubie." : "Masz przy sobie kulę. Możesz załadować działo.";
    },
    result(variant, choice) { return stockFeedback[variant][choice]; }
  };

  // Cropped chart of the Ancient Isles, J16–M18. Both crews look at identical positions.
  const islands = [
    [124, 54, "m-15-2 5-6 7-1 6 3-2 4-6 5-6 1-3-3Z"],
    [140, 52, "m-8-4 5-6 9 2 4 4-4 7-6 4-8-3 3-4Z"],
    [155, 50, "m-4-3 5-4 6 2 2 5-6 4-7-1Z"],
    [194, 54, "m-3 0 2-3 3 2-1 3-3 1Z"],
    [271, 57, "m-15-5 5-9 10-1 5 5 9 3 1 9-5 5-5-3-3 5-9-2-2-5-7 1-2-4Z"],
    [202, 114, "m-8 1 2-5 7-4 7 3 3 5-4 4-9 2-6-2Z"],
    [71, 163, "m-12-9 5-5 7 2 6 4 2 6 6 4-1 5-8 4-9-2-2-6-9-1 3-7Z"],
    [267, 161, "m-9 0 2-5 7-3 7 3 3 5-4 3-4-2-3 2-8-1Z"]
  ];
  const islandArt = islands.map(([x, y, coast], index) => {
    const hills = index !== 3 ? `<path d="m-5 2 3-5 2 2 2-3 3 6-4-3-1 2-2-2Z" fill="#596650"/><path d="m-3 0 1-3 2 2-2-1Z" fill="#e6d9aa"/><path d="m-5 4 3-1 1 1 4-1" fill="none" stroke="#ad9a6f" stroke-width=".6"/>` : "";
    return `<g transform="translate(${x} ${y})" stroke-linejoin="round"><path d="${coast}" stroke="#83a69b" stroke-width="7" fill="none" opacity=".42"/><path d="${coast}" stroke="#dae2c5" stroke-width="3.7" fill="#cfc18e"/><path d="${coast}" stroke="#777957" stroke-width=".8" fill="none"/><path d="${coast}" transform="translate(-.6 -.7) scale(.72 .64)" fill="#8e9873"/>${hills}</g>`;
  }).join("");
  const compassRose = `<g transform="translate(282 179)" fill="none" stroke="#847a55" stroke-width=".9" opacity=".86"><circle r="8"/><circle r="6.4"/><path d="m0-15 2.4 12.5L12 0l-9.6 2.5L0 13l-2.4-10.5L-13 0l10.6-2.5Z" fill="#dac69a"/><path d="M0-15 0 0l2.4-2.5ZM12 0H0l2.4 2.5ZM0 13V0l-2.4 2.5ZM-13 0H0l-2.4-2.5Z" fill="#837653" stroke="none"/></g>`;
  const shipModel = `<path d="m0-16 5 8 3 8-1 11-2 6-10 0-3-8V-1l3-9Z" fill="#423d32" stroke="#423c2c" stroke-width="1.2"/>
    <path d="m0-13 4 9 2 9-2 9h-8l-2-9 2-10Z" fill="#d5b17b"/><path d="m-5 2 1-6 8-1 2 5Z" fill="#f4dfaa" stroke="#6e593e" stroke-width="1.3"/><path d="m0-10 .7 20m-5 .3 8-.5" stroke="#7b603e" stroke-width="1.4"/>`;
  const shadowHull = `<path d="m0-15 5 7 2 8-1 11-2 5h-9l-2-11 1-10Z" fill="#363b34" stroke="#5d5946" stroke-width="1"/>`;
  function pennant(grade) {
    const marks = Array.from({ length: grade }, (_, i) =>
      `<path d="M${1 + i * 3} -15v${7.7 - i * .88}" stroke="#ee7959" stroke-width="1.5"/>`
    ).join("");
    return `<path d="m-2 6-.3-23" stroke="#52422c" stroke-width="2"/><path d="M-2 -17Q10 -15 21 -16Q12 -12 -2 -5Z" fill="#4a2f2c" stroke="#502f28" stroke-width="1"/>${marks}`;
  }
  function shipMarker(x, y, heading, body, flag = "") {
    return `<g transform="translate(${x} ${y})"><g transform="rotate(${heading})">${body}</g>${flag}</g>`;
  }
  const focusRing = `<path data-ring d="M113 101q-2-14-19-15-19-2-23 13-4 14 12 20 18 7 29-8 3-6 2-12" pathLength="1" fill="none" stroke="#6d4532" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="1"/>`;

  function tableIllustration(rival, variant) {
    const id = rival ? "rival" : "ours";
    const p = "port-" + id;
    const flag = pennant(variant + 4);
    const ownPosition = shipMarker(93, 103, 27, rival ? shadowHull : shipModel);
    const reaper = shipMarker(219, 80, -26, rival ? shipModel : shadowHull, flag);
    const rivets = [[7,9],[313,9],[7,205],[313,205]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.5" fill="#9a8051" stroke="#382c25"/><path d="m${x-1} ${y+1} 2-2" stroke="#5a422e"/>`).join("");
    const grain = Array.from({length: 9}, (_, i) => `<path d="M0 ${8+i*26}q48 -5 72-1t54-1q30-3 50-1t56 1q48-4 88 1m-232 4q43-2 65 0m93-4 45 3"/>`).join("");
    const marks = ["J", "K", "L", "M"].map((letter,i) => `<text x="${75+i*64}" y="31">${letter}</text>`).join("") + [16,17,18].map((n,i) => `<text x="31" y="${66+i*51}">${n}</text>`).join("");
    return `<svg class="port-chart-art" viewBox="0 0 320 214" aria-hidden="true"><defs>
      <linearGradient id="${p}-timber" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#49392f"/><stop offset=".44" stop-color="#72503b"/><stop offset="1" stop-color="#44342e"/></linearGradient>
      <radialGradient id="${p}-wash" cx="45%" cy="40%" r="68%"><stop stop-color="#a9c5b8" stop-opacity=".87"/><stop offset=".74" stop-color="#b9cbb9" stop-opacity=".74"/><stop offset="1" stop-color="#b7bb9c" stop-opacity=".28"/></radialGradient>
      <pattern id="${p}-woodgrain" width="145" height="59" patternUnits="userSpaceOnUse"><g fill="none" stroke="#c59c68" stroke-width=".8" opacity=".32"><path d="M-8 9q28 4 48 0t45 0q20 2 42-1m-118 6q28 2 42-.7m-61 16q44 4 57 1t30 1 38 1m-4 9q16-2 37 0M-4 52q24-2 48 1t45-1m16 0q19 1 43-2"/><path d="M58 31q9-9 24-1 8 3 18 2-13 5-28 1-4-4-14-2Zm7-1q6-3 13 0-5 2-13 0Z"/></g></pattern>
      <radialGradient id="${p}-paper" cx="45%" cy="42%" r="78%"><stop stop-color="#e7dcad"/><stop offset=".66" stop-color="#d7c899"/><stop offset=".92" stop-color="#bda57b"/><stop offset="1" stop-color="#a68963"/></radialGradient>
      <linearGradient id="${p}-roll"><stop stop-color="#544634"/><stop offset=".18" stop-color="#a78c67"/><stop offset=".44" stop-color="#f2dcaa"/><stop offset=".67" stop-color="#dfca95"/><stop offset="1" stop-color="#8d7452"/></linearGradient>
      <pattern id="${p}-paper-fibre" width="124" height="124" patternUnits="userSpaceOnUse"><image href="../assets/paper-grain.png" width="124" height="124"/></pattern>
      <clipPath id="${p}-area"><path d="m18 13 54 2 41-2 60 2 48-1 43-1 37 2 2 46-1 7 2 33-1 48 1 45-45 3-44-1-77 2-56-2-63 2-2-47 1-36-2-34Z"/></clipPath>
      <clipPath id="${p}-open"><rect data-unroll x="0" y="0" width="${rival ? 17 : 320}" height="214"/></clipPath>
      </defs><rect width="320" height="214" fill="url(#${p}-timber)"/><g fill="none" stroke="#2e2c29" opacity=".5" stroke-width="1">${grain}</g>
      <path d="m0 43 112 1 20-2 188-1M0 94l127 2 86-3 107 1M0 144l117-2 76 1 127-2M0 189l111 2 123-3 86 1" fill="none" stroke="#342d28" stroke-width="3"/>
      <rect width="320" height="214" fill="url(#${p}-woodgrain)"/><rect width="320" height="214" fill="url(#${p}-paper-fibre)" opacity=".22"/>
      <g clip-path="url(#${p}-open)"><path d="m19 16 117 2 97-1 71 1 2 181-116 1-96 1-74-2Z" fill="#241f20" opacity=".56"/><g clip-path="url(#${p}-area)"><rect x="12" y="10" width="298" height="193" fill="url(#${p}-paper)"/><rect x="41" y="34" width="258" height="156" fill="url(#${p}-wash)"/>
      <path d="M52 56q20 7 28-2m-21 7q9 2 15-1m83 38q12 4 22-1m-9 4 7-1m-54 42q11 3 20-1m95-16q18-1 23-5m0-38q15 3 23-1m-92 83q14 1 24-3m-31 6 13-1" fill="none" stroke="#819e92" stroke-width=".85" opacity=".6"/><rect x="12" y="10" width="298" height="193" fill="url(#${p}-paper-fibre)" opacity=".7"/>
      <path d="M44 37H298V188H44ZM108 37v151m64-151v151m64-151v151M44 87h254M44 138h254" stroke="#7c7858" stroke-width=".8" opacity=".55" fill="none"/>
      <g text-anchor="middle" fill="#726144" font-family="Georgia, serif" font-size="10">${marks}</g>${islandArt}${compassRose}
      <g text-anchor="middle" font-family="Georgia, serif" font-size="7.8" font-style="italic" fill="#605b43"><text x="141" y="74">Snake Island</text><text x="201" y="133">Paradise Spring</text><text x="271" y="80">Crook’s Hollow</text><text x="76" y="185">Plunder Outpost</text></g>
      <g fill="none" stroke="#ab9672" stroke-width=".6" opacity=".7"><path d="M166 12q-3 45 0 83l-1 103M16 107q51 3 99-1t98 0 92 1"/></g>
      ${rival && variant === 0 ? "" : ownPosition}${reaper}${focusRing}</g></g>
      ${rival ? `<g data-roll transform="translate(18 0)"><path d="m-3 12 11 2 5 8v171l-7 7-9-3Z" fill="#2c261e" opacity=".35" transform="translate(3 1)"/><path d="M-6 13q6-6 13 0l1 48-1 47 1 53-1 35q-7 8-14 0l1-75-1-55Z" fill="url(#${p}-roll)" stroke="#755d43" stroke-width="1"/><ellipse cx=".5" cy="13.5" rx="6.4" ry="3.1" fill="#b3966c" stroke="#665038"/><ellipse cx="1" cy="13.7" rx="3.5" ry="1.4" fill="#756140"/></g>` : ""}${rivets}</svg>`;
  }
  const mapFeedback = [
    ["Trafnie. Twoja mapa pokazuje Żniwiarza IV. Na jego stole nie ma znacznika twojego slupa. Gdy osiągnie stopień V, sprawdź oba stoły jeszcze raz.", "Na stole Żniwiarza IV widać jego własny statek. Twojego slupa jeszcze tam nie ma. Ty już widzisz jego proporzec.", "To twoja załoga widzi Żniwiarza IV. Jego flaga ujawnia go innym załogom, a do wykrywania emisariuszy na własnej mapie potrzebuje stopnia V."],
    ["Spójrz na drugi stół. Żniwiarz V widzi już pozycje aktywnych emisariuszy. Twoja flaga Zbieraczy Złota sprawia, że jesteś wśród nich.", "Trafnie. Ty nadal widzisz Żniwiarza, a na jego stole pojawiła się sylwetka w miejscu twojego slupa. Z mapy poznaje twoją pozycję. Twoja kompania i stopień pozostają tajemnicą.", "Twoja mapa nadal pokazuje Żniwiarza. Osiągnięcie stopnia V dodatkowo ujawnia mu twoją pozycję, bo płyniesz jako emisariusz Zbieraczy Złota."]
  ];
  const chartViews = new WeakMap();
  function renderTables(board, { variant, choice, step }) {
    let view = chartViews.get(board);
    if (!view || view.variant !== variant) {
      const grade = variant === 0 ? "IV" : "V";
      board.innerHTML = `<div class="port-chart"><div class="port-tables">
        <section class="port-table"><p class="port-table-title">Twój stół</p><div class="port-tabletop">${tableIllustration(false, variant)}</div><p class="port-reading">Twój slup i proporzec Żniwiarza ${grade}</p></section>
        <section class="port-table"><p class="port-table-title">Stół Żniwiarza ${grade}</p><div class="port-tabletop">${tableIllustration(true, variant)}<span class="port-rolled-label">Mapa zwinięta</span></div><p class="port-reading" data-reading></p></section></div></div>`;
      view = { variant, roll: board.querySelector("[data-roll]"), clip: board.querySelectorAll("[data-unroll]")[1], rings: [...board.querySelectorAll("[data-ring]")], label: board.querySelector(".port-rolled-label"), reading: board.querySelector("[data-reading]") };
      chartViews.set(board, view);
    }
    view.reading.textContent = choice === null ? "Przewidź, co zobaczy druga załoga." : step < 1 ? "Odsłaniasz drugi stół…" : variant === 0 ? "Tylko statek Żniwiarza" : "Statek Żniwiarza i cień obcego emisariusza";
  }
  function unrollChart(board, { choice, progress }) {
    const view = chartViews.get(board);
    const t = choice === null ? 0 : ease(progress);
    const x = 18 + t * 285;
    view.clip.setAttribute("width", x + 1);
    view.roll.setAttribute("transform", `translate(${x} 0)`);
    view.roll.setAttribute("opacity", 1 - ease((t - .97) / .03));
    view.label.style.opacity = String(1 - ease(t * 3));
    const inspection = choice === null ? 0 : ease(progress - 1);
    for (const ring of view.rings) {
      ring.setAttribute("stroke-dashoffset", 1 - inspection);
      ring.setAttribute("opacity", inspection > 0 ? 1 : 0);
    }
  }
  lessons.widocznosc = {
    question: "Czy na drugim stole map widać twój slup?",
    choices: ["Tylko my widzimy rywala", "Widzimy się nawzajem", "Tylko Żniwiarz widzi rywala"],
    variants: [
      { label: "Żniwiarz IV", situation: "Płyniesz po High Seas jako emisariusz Zbieraczy Złota. Na twoim stole map widnieje Żniwiarz IV stopnia. Nie masz oznaczonego skarbu ani dodatkowej flagi ujawniającej pozycję." },
      { label: "Żniwiarz V", situation: "Pozycje statków i twoja flaga Zbieraczy Złota pozostały takie same. Żniwiarz osiągnął V stopień. Przewidź, co pokazuje teraz każdy ze stołów." }
    ],
    frames: ["Przewidywanie", "Drugi stół", "Porównanie pozycji"],
    stageDuration: 1150,
    render: renderTables,
    animate: unrollChart,
    caption(variant, choice, step) {
      if (choice === null || step === 0) return `Na swoim stole widzisz własny slup i sylwetkę z proporcem Żniwiarza ${variant === 0 ? "IV" : "V"}. Wybierz odpowiedź, aby zajrzeć na drugi stół.`;
      const observation = variant === 0 ? "Na stole Żniwiarza IV jest tylko jego własny statek. W miejscu twojego slupa widać wodę." : "Na stole Żniwiarza V widać sylwetkę obcego emisariusza w miejscu twojego slupa. Mapa nie zdradza mu twojej kompanii ani stopnia.";
      return observation + " Odręczny okrąg to dopisek atlasu, który pomaga porównać to samo miejsce na obu mapach.";
    },
    result(variant, choice) { return mapFeedback[variant][choice]; }
  };
})();
