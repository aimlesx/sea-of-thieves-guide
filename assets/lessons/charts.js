(() => {
  "use strict";

  const lessons = window.atlasLessons ||= {};
  const charts = new WeakMap();

  // Coordinates use a 100 × 100 chart, while hulls, labels and strokes stay legible in screen pixels.
  function makePen(canvas, palette) {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return null;
    const density = Math.min(window.devicePixelRatio || 1, 3);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    function xy([x, y]) { return [width * x / 100, height * y / 100]; }
    function path(points) {
      ctx.beginPath();
      points.forEach((point, index) => {
        const [x, y] = xy(point);
        if (index) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
    }
    function stroke(points, color, size = 1.5, dash = []) {
      path(points);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function fill(points, color, edge) {
      path(points);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    function arrow(from, to, color, dash = []) {
      stroke([from, to], color, 1.7, dash);
      const [x0, y0] = xy(from), [x, y] = xy(to);
      const angle = Math.atan2(y - y0, x - x0);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-6, -3.2);
      ctx.lineTo(0, 0);
      ctx.lineTo(-6, 3.2);
      ctx.stroke();
      ctx.restore();
    }
    function label(value, point, align = "center", color = "#f4ead1") {
      const [x, y] = xy(point);
      ctx.font = "600 " + (width < 400 ? 12 : 14) + "px system-ui, sans-serif";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#143e40";
      ctx.strokeText(value, x, y);
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }
    const wash = ctx.createLinearGradient(0, height, width, 0);
    wash.addColorStop(0, palette.sea);
    wash.addColorStop(.57, "#1c5452");
    wash.addColorStop(1, "#113c40");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#d8d0aa21";
    ctx.lineWidth = .65;
    ctx.beginPath();
    for (let x = 10; x < width; x += 32) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
    for (let y = 12; y < height; y += 32) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
    ctx.stroke();
    return { ctx, width, height, xy, stroke, fill, arrow, label, palette };
  }

  function drawHull(pen, at, heading, role) {
    const { ctx, xy, width, palette } = pen;
    ctx.save();
    ctx.translate(...xy(at));
    ctx.rotate(heading * Math.PI / 180);
    const scale = width < 410 ? .83 : 1.05;
    ctx.scale(scale, scale);
    const color = palette[role];
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.quadraticCurveTo(9, -6, 7, 11);
    ctx.lineTo(4, 15);
    ctx.lineTo(-4, 15);
    ctx.lineTo(-7, 11);
    ctx.quadraticCurveTo(-9, -6, 0, -17);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#102f35";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#204844";
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(4, -4); ctx.lineTo(-4, -4); ctx.fill();
    ctx.fillRect(-6, 2, 12, 2);
    ctx.fillRect(-4, 9, 8, 1.5);
    ctx.restore();
  }

  function makeChart(board, draw, state, legend) {
    let chart = charts.get(board);
    if (!chart) {
      const wrapper = document.createElement("div");
      wrapper.className = "sailing-plot";
      const canvas = document.createElement("canvas");
      const key = document.createElement("div");
      key.className = "sailing-plot-key";
      for (const [kind, name] of legend) {
        const item = document.createElement("span");
        const swatch = document.createElement("i");
        swatch.className = "plot-" + kind;
        item.append(swatch, name);
        key.append(item);
      }
      wrapper.append(canvas, key);
      board.replaceChildren(wrapper);
      const css = getComputedStyle(board);
      const palette = Object.fromEntries([["own", "--own"], ["foe", "--foe"], ["risk", "--risk"], ["sea", "--chart"]]
        .map(([key, variable]) => [key, css.getPropertyValue(variable).trim()]));
      chart = { state };
      chart.repaint = () => {
        const pen = makePen(canvas, palette);
        if (pen) draw(pen, chart.state);
      };
      charts.set(board, chart);
      new ResizeObserver(chart.repaint).observe(canvas);
    }
    chart.state = state;
    chart.repaint();
  }

  const coast = [[0, 2], [14, 0], [22, 7], [19, 16], [25, 22], [22, 32], [14, 38], [15, 47],
    [12, 56], [16, 63], [14, 74], [8, 84], [11, 92], [5, 100], [0, 100]];
  function drawBay(pen) {
    for (const offset of [5, 2.5]) {
      pen.stroke(coast.slice(1, -1).map(([x, y]) => [x + offset, y]), "#b2cda65c", 1);
    }
    pen.fill(coast, "#c8b880", "#f6dda0");
    pen.fill([[0, 6], [14, 5], [16, 12], [12, 19], [17, 26], [13, 30], [7, 28], [0, 38]], "#8b9868");
    pen.fill([[0, 55], [8, 48], [6, 57], [12, 63], [8, 73], [2, 79], [0, 77]], "#8b9868");
    pen.fill([[10, 48], [33, 48], [33, 51], [10, 51]], "#bc9057", "#513c29");
    for (let x = 14; x < 33; x += 2.7) pen.stroke([[x, 48], [x, 51]], "#5e513a", .8);
    pen.fill([[36, 22], [38, 17], [42, 16], [44, 21], [42, 25], [38, 25]], "#93a298", "#e7ddbc");
    pen.fill([[42, 24], [44, 18], [48, 20], [49, 24], [46, 27]], "#748a81", "#d4d1ae");
    pen.stroke([[37, 22], [39, 20], [41, 18]], "#e1ddc2", 1.2);
    pen.label("Pomost", [21, 58]);
    pen.label("Skały", [42, 10]);
    pen.label("Wyjście", [96, 63], "right");
    pen.arrow([81, 69], [95, 69], pen.palette.risk);
  }

  const berth = {
    variants: [
      { label: "Miejsce na manewr", situation: "Skały są przed dziobem. Pomost masz po lewej, a wyjście z zatoki po prawej. Jest miejsce, żeby wytracić prędkość." },
      { label: "Blisko skał", situation: "Ten sam slup, prędkość i układ zatoki. Zaczynasz bliżej skał i masz mniej miejsca na hamowanie." }
    ],
    choices: ["Podnieś żagiel i skręć ku wyjściu", "Podnieś żagiel dopiero przy pomoście", "Rzuć kotwicę teraz"],
    question: "Jak zatrzymasz slup i zostawisz sobie drogę z zatoki?",
    frames: ["Podejście", "Zatrzymanie", "Próba odejścia"],
    render(board, state) {
      makeChart(board, drawBerth, state, [["own", "Tor slupa"], ["exit", "Plan odejścia"]]);
    },
    caption(variant, choice, step) {
      if (choice === null || step === 0) return variant
        ? "Dziób wskazuje skały tuż przed pomostem. Wolna woda jest po prawej."
        : "Slup zbliża się do pomostu. Skały leżą na przedłużeniu kursu, a wyjście jest po prawej.";
      if (step === 2) return berthStops[variant][choice] + " Kropki prowadzą od miejsca postoju ku wyjściu.";
      return berthStops[variant][choice];
    },
    result(variant, choice) { return berthResults[variant][choice]; }
  };
  const berthStops = [
    ["Slup wytracił prędkość przy pomoście, z dziobem ku wolnej wodzie i podniesioną kotwicą.",
     "Slup minął pomost i stanął blisko skał, dziobem w ich stronę.",
     "Kotwica zatrzymała slup daleko od pomostu. Dziób wciąż wskazuje skały."],
    ["Slup zaczął skręt, lecz z rozpędu otarł się o skały.",
     "Żagiel poszedł w górę za późno. Dziób dotknął skał.",
     "Kotwica zatrzymała slup przed skałami. Do wyjścia trzeba jeszcze zmienić kierunek."]
  ];
  const berthResults = [
    ["Wystarczy opuścić żagiel. Wczesny skręt ustawił dziób na wyjście, a kotwica jest w górze.",
     "Pomost został za rufą. Przed opuszczeniem żagla obróć slup ku wolnej wodzie, żeby ominąć skały.",
     "Slup stoi bezpiecznie, lecz daleko od pomostu. Przed odejściem podnieś żagiel, wybierz kotwicę i ustaw dziób na wyjście."],
    ["Zabrakło miejsca na wyhamowanie żaglem. Sprawdź kadłub po otarciu i wykręć dziób ku wyjściu.",
     "Późne hamowanie kończy się uderzeniem. Sprawdź przeciek i ustaw dziób na wolną wodę przed ponownym rozpędzeniem.",
     "Kotwica ocaliła kadłub w ciasnym podejściu. Przy podniesionym żaglu wybierz kotwicę, potem obróć dziób i odpłyń."]
  ];
  // Each route ends at the actual stop. The dotted exit shows the departure after the indicated preparations.
  function drawBerth(pen, { variant, choice, step }) {
    drawBay(pen);
    const start = [41, variant ? 39 : 86];
    if (choice === null || step === 0) {
      pen.arrow([41, start[1] + 8], [41, start[1] - (variant ? 8 : 13)], pen.palette.own);
      drawHull(pen, start, 0, "own");
      return;
    }
    const routes = variant
      ? [[[41.3, 35], [42.5, 32], [44, 30]], [[41, 33], [41, 29]], [[41, 36]]]
      : [[[40, 67], [40, 59], [42, 54], [47, 51], [52, 50]], [[41, 52], [41, 41], [41, 33]], [[41, 78]]];
    const route = [start, ...routes[choice]];
    const last = route.at(-1);
    pen.stroke(route, pen.palette.own, 2.6);
    if (step === 2) {
      const bend = [Math.max(last[0] + 16, 62), last[1]];
      const exit = [88, last[1] < 48 ? 52 : last[1]];
      pen.stroke([last, bend, exit], pen.palette.risk, 2, [2, 5]);
      pen.arrow(exit, [95, exit[1]], pen.palette.risk, [2, 5]);
    }
    drawHull(pen, last, choice === 0 ? (variant ? 31 : 85) : 0, "own");
    if (choice === 2) pen.label("Kotwica w dole", [48, last[1] + 9], "left", pen.palette.risk);
    else if (variant) pen.label("Kontakt ze skałą", [50, 35], "left", pen.palette.foe);
  }

  function impactMark(pen, point, number, hit) {
    const { ctx, xy } = pen;
    const [x, y] = xy(point);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = hit ? pen.palette.risk : "#edf5e6";
    ctx.fillStyle = "#143e40";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (hit) {
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 8;
        const radius = i % 2 ? 4.5 : 10;
        if (!i) ctx.moveTo(radius * Math.cos(angle), radius * Math.sin(angle));
        else ctx.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
      }
      ctx.closePath();
    } else {
      ctx.ellipse(0, 2, 7.5, 3, 0, 0, Math.PI * 2);
      ctx.moveTo(-4, -3); ctx.lineTo(-7, -7);
      ctx.moveTo(0, -3); ctx.lineTo(0, -9);
      ctx.moveTo(4, -3); ctx.lineTo(7, -7);
    }
    ctx.stroke();
    const labelX = number === 1 ? -13 : 13;
    ctx.beginPath();
    ctx.arc(labelX, 9, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#f8f0da";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(number), labelX, 9);
    ctx.restore();
  }

  const secondImpact = [
    ["Gwiazda 2 leży na kadłubie rywala.", "Plusk 2 wypada przed dziobem i bliżej twojego slupa.", "Plusk 2 również wypada między slupami, na wysokości rywala."],
    ["Plusk 2 wypada za linią kursu rywala i za jego rufą.", "Gwiazda 2 leży na kadłubie rywala.", "Plusk 2 leży na linii kursu rywala, znów za jego rufą."]
  ];
  const shotResults = [
    ["Podniesienie działa dało trafienie. Pierwsza kula miała dobre wyprzedzenie i potrzebowała więcej zasięgu.",
     "Zwiększenie wyprzedzenia przesunęło strzał wzdłuż kursu. W tej sytuacji pomogłoby podniesienie działa.",
     "Ustawienie działa dało ponownie zbyt krótki strzał. Zachowaj wyprzedzenie i podnieś działo."],
    ["Pierwsza kula doleciała na właściwą odległość. Podnosząc działo, zmieniasz zasięg, a potrzebujesz poprawić wyprzedzenie.",
     "Większe wyprzedzenie dało trafienie. Podczas lotu kuli rywal zdążył wpłynąć w wybrane miejsce.",
     "Utrzymanie ustawienia powtórzyło chybienie za rufą. Póki rywal utrzymuje kurs, przesuń celowanie w stronę jego dziobu."]
  ];
  const shot = {
    question: "Co zmienisz przed drugim strzałem?",
    choices: ["Podnieś działo", "Celuj dalej przed dziób rywala", "Powtórz ustawienie"],
    variants: [
      { label: "Plusk przed burtą", situation: "Rywal jest na twojej prawej burcie. Oba slupy płyną ku górze mapy. Pierwsza kula wpadła do wody na wysokości środka jego kadłuba, po twojej stronie." },
      { label: "Plusk za rufą", situation: "Kursy i prędkości slupów są identyczne jak w pierwszej próbie. Tym razem plusk wypada na linii ruchu przeciwnika, za jego rufą." }
    ],
    frames: ["Pierwszy plusk", "Drugi strzał", "Porównanie"],
    render(board, state) {
      makeChart(board, drawExchange, state, [["own", "Twój slup"], ["foe", "Rywal"]]);
    },
    caption(variant, choice, step) {
      if (choice === null || step === 0) return variant
        ? "Znacznik 1 leży na linii kursu rywala, za jego rufą."
        : "Znacznik 1 leży na wysokości śródokręcia rywala, między dwoma slupami.";
      if (step === 1) return "Slupy przesunęły się wzdłuż swoich torów. Druga kula jest w locie, a znacznik 1 pokazuje poprzedni plusk.";
      const firstImpact = variant ? "Plusk 1 został za rufą." : "Plusk 1 leży między torami obu slupów.";
      return firstImpact + " " + secondImpact[variant][choice];
    },
    result(variant, choice) { return shotResults[variant][choice]; }
  };
  function drawExchange(pen, { variant, choice, step }) {
    const frame = choice === null ? 0 : step;
    const own = [23, 55 - frame * 6], foe = [72, 53 - frame * 6];
    pen.stroke([[23, 80], own], pen.palette.own, 2);
    pen.arrow(own, [23, own[1] - 14], pen.palette.own);
    pen.stroke([[72, 84], foe], pen.palette.foe, 2, [5, 5]);
    pen.arrow(foe, [72, foe[1] - 17], pen.palette.foe, [5, 5]);
    const first = variant ? [72, 69] : [51, 53];
    const second = variant ? [[88, 59], [72, 41], [72, 59]][choice] : [[72, 41], [51, 25], [51, 41]][choice];
    pen.stroke([[23, 55], first], "#d9d9c288", 1.2, [1, 5]);
    if (frame === 2) pen.stroke([own, second], "#f2dea680", 1.4, [1, 5]);
    if (frame === 1) {
      const midway = [(own[0] + second[0]) / 2, (own[1] + second[1]) / 2];
      pen.stroke([own, midway], "#d9c0a3", 1.6, [2, 5]);
      const { ctx, xy } = pen;
      ctx.beginPath();
      ctx.arc(...xy(midway), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#f6d69d";
      ctx.fill();
    }
    drawHull(pen, own, 0, "own");
    drawHull(pen, foe, 0, "foe");
    impactMark(pen, first, 1, false);
    if (frame === 2) impactMark(pen, second, 2, variant === choice);
    pen.label("Twój slup", [23, 90]);
    pen.label("Rywal", [72, 90]);
  }

  lessons.postoj = berth;
  lessons.strzal = shot;
})();
