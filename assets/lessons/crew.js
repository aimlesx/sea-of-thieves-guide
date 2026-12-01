(() => {
  "use strict";

  const atlas = (window.atlasLessons ||= {});
  const width = 480;
  const height = 220;

  // Fractions of the hold are illustrative. One bucket takes one interval;
  // the plank seals the breach after two uninterrupted intervals.
  const inflow = 9;
  const bucket = 42;

  function holdState(variant, choice, step) {
    const start = variant === 0 ? 25 : 86;
    const initial = { water: start, hole: "Otwarta", action: "Obserwujesz przeciek." };
    if (choice === null || step === 0) return initial;

    if (choice === 0) {
      const afterBucket = Math.max(0, start + inflow - bucket);
      if (step === 1) return { water: afterBucket, hole: "Otwarta", action: "Wylewasz wiadro za burtę.", pouring: true };
      if (step === 2) return { water: afterBucket + inflow, hole: "W naprawie", action: "Przykładasz deskę. Woda wciąż napływa." };
      return { water: afterBucket + 2 * inflow, hole: "Załatana", action: "Deska jest przybita. Woda przestaje napływać." };
    }

    if (step === 1) return { water: start + inflow, hole: "W naprawie", action: "Przykładasz deskę. Woda wciąż napływa." };
    const atSeal = start + 2 * inflow;
    if (atSeal >= 100) return { water: 100, hole: "Otwarta", action: "Slup tonie, zanim kończysz naprawę.", sunk: true };
    if (step === 2) return { water: atSeal, hole: "Załatana", action: "Kończysz naprawę. Dopływ ustał." };
    return { water: Math.max(0, atSeal - bucket), hole: "Załatana", action: "Po naprawie wylewasz wodę za burtę.", pouring: true };
  }

  function waterName(level) {
    if (level >= 100) return "Sięga pokładu";
    if (level >= 82) return "Tuż pod pokładem";
    if (level >= 50) return "Powyżej połowy";
    if (level >= 31) return "Poniżej połowy";
    if (level >= 10) return "Nisko przy dnie";
    return level ? "Resztka przy dnie" : "Dno odsłonięte";
  }

  function stroke(ctx, path, color, weight = 1.5) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke(new Path2D(path));
  }

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }

  function setupPlate(board, metrics, showLegend) {
    const plate = document.createElement("div");
    plate.className = "crew-plate";
    const canvas = document.createElement("canvas");
    canvas.className = "crew-illustration";
    canvas.width = width * 2;
    canvas.height = height * 2;
    plate.append(canvas);

    if (showLegend) {
      const legend = document.createElement("div");
      legend.className = "crew-map-key";
      const names = ["Twój slup", "Drugi slup", "Przewidywany kurs"];
      for (const name of names) {
        const label = document.createElement("span");
        label.textContent = name;
        legend.append(label);
      }
      plate.append(legend);
    }

    const readout = document.createElement("dl");
    readout.className = "crew-readouts";
    for (const [label, value] of metrics) {
      const pair = document.createElement("div");
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = label;
      detail.textContent = value;
      pair.append(term, detail);
      readout.append(pair);
    }
    plate.append(readout);
    board.replaceChildren(plate);

    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const css = getComputedStyle(board);
    return {
      ctx,
      own: css.getPropertyValue("--own").trim() || "#99f0d7",
      foe: css.getPropertyValue("--foe").trim() || "#ffa08a",
      gold: css.getPropertyValue("--risk").trim() || "#f7ce73"
    };
  }

  function waterPlate(board, { variant, choice, step }) {
    const state = holdState(variant, choice, step);
    const { ctx, own, gold } = setupPlate(board, [
      ["Poziom wody", waterName(state.water)],
      ["Dziura w kadłubie", state.hole]
    ], false);
    const ivory = "#eee1b6";
    const timber = "#ac8656";
    const hull = "M 48 110 Q 89 113 113 108 L 146 117 L 350 117 L 363 100 L 411 100 L 399 159 Q 379 185 338 193 Q 274 210 173 198 Q 109 193 81 164 Q 60 146 48 110 Z";
    const hold = "M 66 124 Q 84 127 110 124 L 146 132 L 352 132 L 363 112 L 400 112 L 390 156 Q 366 180 334 186 Q 270 202 174 191 Q 117 186 91 160 Q 77 146 66 124 Z";

    // Exterior silhouette and rigging sit behind the hull's cutaway.
    stroke(ctx, "M 7 151 Q 23 146 39 150 T 69 151 M 405 151 Q 418 146 435 150 T 472 149 M 15 159 L 39 158 M 426 157 L 450 158", "#75ad9f", 1.4);
    stroke(ctx, "M 36 96 L 93 119 M 29 92 L 64 102", timber, 4);
    stroke(ctx, "M 200 116 L 204 21", "#c5a77a", 4);
    stroke(ctx, "M 37 96 L 203 27 L 393 106 M 202 34 L 147 115", "#c5a77a", 1.1);
    fill(ctx, "M 204 22 Q 211 15 221 21 T 242 18 L 235 25 Q 225 31 216 27 Q 211 24 204 28 Z", "#e7ae65");
    stroke(ctx, "M 132 51 L 262 59", timber, 3.5);
    fill(ctx, "M 138 52 L 255 60 L 244 69 L 232 66 L 220 70 L 206 65 L 191 68 L 177 63 L 166 66 L 149 59 Z", ivory);
    stroke(ctx, "M 156 53 L 155 60 M 178 55 L 176 62 M 201 57 L 199 64 M 225 58 L 223 66 M 247 59 L 245 67", timber, 1.3);
    stroke(ctx, "M 323 116 L 320 88 L 368 81 L 386 99 M 319 91 L 368 85", timber, 2.4);
    fill(ctx, hull, "#9f754c");
    ctx.save();
    ctx.clip(new Path2D(hold));
    ctx.fillStyle = "#183d3b";
    ctx.fillRect(30, 94, 390, 111);
    for (let x = 68; x < 404; x += 35) {
      stroke(ctx, `M ${x} 110 Q ${x+4} 167 ${x+20} 197`, "#846e51", 2);
    }
    const surface = 195 - state.water * .63;
    const wave = `M 42 ${surface} Q 60 ${surface - 2} 77 ${surface} T 113 ${surface} T 150 ${surface} T 184 ${surface} T 220 ${surface} T 255 ${surface} T 290 ${surface} T 325 ${surface} T 360 ${surface} T 395 ${surface} L 422 ${surface} L 422 212 L 42 212 Z`;
    fill(ctx, wave, "#3a8479");
    ctx.save();
    ctx.clip(new Path2D(wave));
    for (let x = 2; x < 454; x += 14) {
      stroke(ctx, `M ${x} 202 l 43 -95`, "#50988a", .9);
    }
    ctx.restore();
    stroke(ctx, wave, own, 2.2);
    ctx.restore();
    stroke(ctx, hull, ivory, 2.2);
    stroke(ctx, "M 59 113 Q 85 120 111 115 L 145 123 L 350 123 M 152 119 L 345 119 M 361 103 L 410 103", "#f0d1a2", 1.6);

    const planked = state.hole === "Załatana";
    const repairing = state.hole === "W naprawie";
    if (!planked) {
      stroke(ctx, "M 109 168 l 8 3 l -2 -8 l 9 2 l -3 -12", "#082c2a", 7);
      stroke(ctx, "M 109 168 l 8 3 l -2 -8 l 9 2 l -3 -12", gold, 2.3);
      stroke(ctx, "M 123 161 q 12 -12 23 4 M 125 165 q 10 -6 15 -1", own, 2);
    }
    if (planked || repairing) {
      ctx.save();
      ctx.translate(repairing ? 127 : 118, repairing ? 153 : 163);
      ctx.rotate(repairing ? -.7 : -.25);
      ctx.fillStyle = "#d6ac75";
      ctx.fillRect(-18, -5, 37, 10);
      stroke(ctx, "M -11 0 L 10 0", "#82613b", .9);
      ctx.fillStyle = "#183a37";
      ctx.fillRect(-14, -1.5, 2.5, 2.5);
      if (planked) ctx.fillRect(12, -1.5, 2.5, 2.5);
      ctx.restore();
    }
    if (state.pouring) {
      fill(ctx, "M 65 82 l 13 -7 l 9 11 l -11 7 Z", "#d0b28b");
      stroke(ctx, "M 66 82 q -3 -13 9 -10 l 4 2 M 67 86 q -12 -3 -16 8 M 67 89 q -13 1 -12 13", own, 2);
    }
  }

  const waterChoices = ["Wiadro, potem deska", "Deska, potem wiadro"];

  atlas.woda = {
    question: "Od czego zaczniesz ratowanie slupa?",
    choices: waterChoices,
    variants: [
      { label: "Niski poziom wody", situation: "Ostrzał ustał. Przez jedną dziurę napływa woda, która ledwie zakrywa dno. Masz deskę, wiadro i chwilę na działanie." },
      { label: "Woda tuż pod pokładem", situation: "Ostrzał ustał. Przez tę samą dziurę woda napływa w tym samym tempie, ale sięga już niemal pokładu. Masz tę samą deskę i wiadro." }
    ],
    frames: ["Przed ruchem", "Czas jednego wiadra", "Czas jednej naprawy", "Czas na obie czynności"],
    render: waterPlate,
    caption(variant, choice, step) {
      const state = holdState(variant, choice, step);
      if (state.sunk) return "Woda sięgnęła pokładu w trakcie naprawy. Slup tonie, zanim uda się przybić deskę.";
      return `${state.action} Poziom wody — ${waterName(state.water).toLowerCase()}. Dziura — ${state.hole.toLowerCase()}.`;
    },
    result(variant, choice) {
      if (variant === 1) {
        return choice === 0
          ? "Pierwsze wiadro obniżyło wodę na tyle, że slup przetrwał czas przybijania deski. Otwór jest już szczelny, lecz pod pokładem zostało sporo wody. Teraz spokojnie ją wylej."
          : "Woda sięgnęła pokładu jeszcze w trakcie przybijania deski. W tym położeniu jedno szybkie wiadro dałoby czas na ukończenie naprawy.";
      }
      return choice === 0
        ? "Slup ocalał. Po pierwszym wiadrze było niemal sucho, ale przez całą naprawę woda znów napływała. Porównaj stan kadłuba po obu kolejnościach."
        : "Niski poziom wody dał czas na załatanie otworu. Gdy zaczynasz wybierać wodę, przeciek jest już zamknięty. Na dnie zostaje jej mniej.";
    }
  };

  const calls = [
    "Trzymaj działo, ja biorę wodę.",
    "Zostaję przy sterze, zejdź z wiadrem.",
    "Oboje pod pokład, wybieramy wodę."
  ];

  function crewState(rocks, choice, step) {
    if (choice === null || step === 0) return {
      course: rocks ? "Skały na kursie" : "Wolna woda",
      hold: "Woda przybywa", gun: "Strzelec przy dziale"
    };
    const helm = choice === 1;
    const both = choice === 2;
    const course = rocks
      ? (helm ? (step === 1 ? "Sternik skręca" : "Skały minięte") : (step === 1 ? "Kurs na skały" : "Uderzenie w skały"))
      : (helm ? "Kurs pod kontrolą" : "Slup płynie prosto");
    const hold = step === 1 ? (both ? "Dwa wiadra w ruchu" : "Jedno wiadro w ruchu")
      : (rocks && !helm ? "Nowy przeciek" : both ? "Wybrana dwoma wiadrami" : "Wybrana jednym wiadrem");
    return { course, hold, gun: choice === 0 ? "Strzelec przy dziale" : "Działo puste" };
  }

  function vessel(ctx, x, y, angle, ink, enemy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    stroke(ctx, "M -53 -4 Q -34 -3 -25 -8 M -48 3 Q -36 2 -25 6", "#75a69a", 1.1);
    const hull = "M -25 -9 Q -5 -14 14 -7 L 29 0 L 14 7 Q -3 13 -25 9 Q -30 0 -25 -9 Z";
    fill(ctx, hull, "#1c3938");
    stroke(ctx, hull, ink, 2.4);
    stroke(ctx, "M -17 -7 L -17 7 M -11 -7 L -11 7 M 5 -10 Q 0 0 5 10", ink, 1.4);
    fill(ctx, "M 17 -3 L 24 0 L 17 3 Z", ink);
    if (enemy) {
      ctx.save();
      ctx.clip(new Path2D(hull));
      for (let n = -21; n < 28; n += 7) stroke(ctx, `M ${n} -9 l -9 18`, ink, 1.25);
      ctx.restore();
    }
    ctx.restore();
  }

  function rock(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    const shape = "M -14 5 L -10 -4 L -1 -13 L 6 -9 L 15 3 L 8 8 L -6 9 Z";
    fill(ctx, shape, "#b8ab81");
    stroke(ctx, shape, "#e5d1a1", 1.1);
    fill(ctx, "M -1 -13 L -4 1 L 8 8 L 15 3 L 6 -9 Z", "#786e58");
    stroke(ctx, "M -17 11 Q -2 15 15 9", "#75ab9d", 1);
    ctx.restore();
  }

  function crewPlate(board, { variant, choice, step }) {
    const rocks = variant === 1;
    const state = crewState(rocks, choice, step);
    const { ctx, own, foe, gold } = setupPlate(board, [
      ["Kurs slupa", state.course], ["Pod pokładem", state.hold], ["Na burcie", state.gun]
    ], true);

    for (let x = 30; x < width; x += 42) stroke(ctx, `M ${x} 6 L ${x} 211`, "rgba(181,213,181,.10)", .8);
    for (let y = 22; y < height; y += 42) stroke(ctx, `M 6 ${y} L 474 ${y}`, "rgba(181,213,181,.10)", .8);

    if (rocks) {
      rock(ctx, 324, 87, 1.6);
      rock(ctx, 345, 105, .95);
      rock(ctx, 351, 77, .65);
    }
    const turning = rocks && choice === 1 && step > 0;
    ctx.setLineDash([5, 7]);
    stroke(ctx, "M 60 89 L 421 89", "#d7d0ac", 1.7);
    ctx.setLineDash([]);
    const frame = choice === null ? 0 : step;
    const x = [92, 207, 316][frame];
    const y = turning ? [89, 73, 42][frame] : 89;
    const angle = turning && frame === 1 ? -.29 : 0;
    const track = turning
      ? (frame === 1 ? "M 62 89 Q 168 90 207 73" : "M 62 89 Q 158 89 191 78 Q 266 42 316 42")
      : `M 62 89 L ${x} 89`;
    stroke(ctx, track, own, 2.6);
    const foeX = x + 23;
    const occupied = choice === null || frame === 0 || choice === 0;
    if (occupied) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      fill(ctx, "M 0 3 L 42 84 Q 6 97 -39 85 Z", "rgba(174,235,201,.09)");
      ctx.setLineDash([2,5]);
      stroke(ctx, "M -3 15 L 21 80", own, 1.1);
      ctx.restore();
    }
    vessel(ctx, foeX, 172, 0, foe, true);
    vessel(ctx, x, y, angle, own, false);
    if (rocks && frame === 2 && !turning) {
      stroke(ctx, "M 324 75 L 320 63 M 330 75 L 335 62 M 337 81 L 348 71", gold, 2.5);
    }
  }

  atlas.zaloga = {
    question: "Kto schodzi z wiadrem?",
    choices: calls,
    variants: [
      { label: "Wolna woda", situation: "Prowadzisz slup. Kurs jest ustalony, przed dziobem wolna woda. Strzelec ma cel przy prawej burcie, a pod pokładem trzeba wylać jedno wiadro. Co powiesz drugiej osobie?" },
      { label: "Skały na kursie", situation: "Ten sam cel przy prawej burcie i tyle samo wody w kadłubie. Tym razem przed dziobem są skały. Co powiesz drugiej osobie?" }
    ],
    frames: ["Meldunek", "Przy stanowiskach", "Po chwili"],
    render: crewPlate,
    caption(variant, choice, step) {
      const state = crewState(variant === 1, choice, step);
      const call = (choice === null || step === 0) ? "" : `„${calls[choice]}” `;
      return `${call}${state.course}. ${state.hold}. ${state.gun}.`;
    },
    result(variant, choice) {
      const outcomes = [
        [
          "Przed dziobem było dość miejsca na chwilę bez sternika. Ty opanowujesz wodę, a druga osoba zachowuje okazję do strzału.",
          "Trzymasz prosty kurs, strzelec wybiera wodę. Slup jest bezpieczny, ale na chwilę oddajecie okazję do strzału. Spójrz, ile miejsca było przed dziobem.",
          "Dwa wiadra szybko obniżają poziom wody. W tej sytuacji wystarczała jedna osoba. Podczas wspólnego zejścia tracicie okazję przy dziale i nikt nie obserwuje kursu."
        ],
        [
          "Strzelec zachowuje cel, ale slup pozostawiony na prostym kursie uderza w skały. Jedno wiadro daje tylko chwilową ulgę, bo dochodzi nowy przeciek.",
          "Zostajesz przy sterze i mijasz skały. Strzelec opuszcza działo na czas wybrania wody. W tej chwili wolna droga i poziom wody są ważniejsze od kolejnego strzału.",
          "Szybko wybieracie wodę, lecz nikt nie zmienia kursu. Uderzenie w skały otwiera kolejny przeciek. Przy przeszkodzie jedna osoba musi zostać przy sterze."
        ]
      ];
      return outcomes[variant][choice];
    }
  };
})();
