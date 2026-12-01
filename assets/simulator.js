(() => {
  "use strict";

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const timeFormat = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const DEG = Math.PI / 180;
  const STEP = 0.05;
  const FRAMES = 200;
  const GUN_HALF_ARC = 30;
  const GUN_RANGE = 227;

  const scenes = [
    {
      question: "Jak otworzysz ogień, gdy oba slupy płyną prawie na siebie?",
      situation: "Przeciwnik jest przed dziobem i płynie prawie na wprost ciebie. Zanim wejdziesz w zasięg, zdecyduj, którą burtą chcesz go przyjąć.",
      own: [300, 396, 45, 24], foe: [540, 217, 248, 14], foeOrder: [0, 14],
      moves: [
        { label: "Odbij w lewo · pełny żagiel", helm: [[6.4, -7], [10, 3]], sail: 36,
          feedback: "Kąt wpada wcześniej, ale przy tej prędkości szybko mijasz cel. Gdy twój kąt znika, przeciwnik wciąż może odpowiedzieć. Porównaj ten sam skręt z żaglem podniesionym do połowy." },
        { label: "Trzymaj kurs · pełny żagiel", helm: [[10, 0]], sail: 36,
          feedback: "Dystans znika, ale rywal zostaje przed dziobem. Podejście kończy się niebezpiecznym zbliżeniem, zanim twoja burta zdąży wejść do gry." },
        { label: "Odbij w lewo · pół żagla", helm: [[6.4, -7], [10, 3]], sail: 18,
          feedback: "Skręt daje prawej burcie czas na ostrzał, gdy wróg jest jeszcze ustawiony dziobem. Pod koniec jego burta zaczyna cię łapać. To moment na kolejną korektę." }
      ]
    },
    {
      question: "Masz kąt na prawej burcie. Jak go utrzymasz?",
      situation: "Rywal odpływa ukośnie. Teraz tylko ty możesz strzelać, ale odstęp rośnie.",
      own: [300, 310, 5, 18], foe: [435, 292, 55, 18], foeOrder: [-1, 18],
      moves: [
        { label: "Lekko w prawo · pół żagla", helm: [[10, 2.7]], sail: 18,
          feedback: "Łagodny łuk spowalnia oddalanie i trzyma cel w sektorze prawej burty. Obserwuj, czy cel przesuwa się ku dziobowi, czy ku rufie, zanim dodasz steru." },
        { label: "Trzymaj kurs · pół żagla", helm: [[10, 0]], sail: 18,
          feedback: "Przez chwilę masz świetny kąt. Na końcu rywal wciąż jest na trawersie, ale odpłynął poza zasięg. Kontroluj odstęp razem z kątem." },
        { label: "Mocno w prawo · pół żagla", helm: [[10, 16]], sail: 18,
          feedback: "Ster za szybko obraca dziób do celu. Tracisz prawą burtę, a lewa łapie rywala dopiero po długiej przerwie. Zobacz, jak mały skręt utrzymuje ciągły ostrzał." }
      ]
    },
    {
      question: "Nabierasz wody. Jak zyskasz czas na wiadro i naprawę?",
      situation: "Jesteś pod ostrzałem i już płyniesz od przeciwnika. Maszt stoi, a przed dziobem masz wolną wodę.",
      own: [410, 318, 218, 16], foe: [447, 198, 98, 13], foeOrder: [2, 13],
      moves: [
        { label: "Odejdź · pół żagla", helm: [[10, 0]], sail: 15,
          feedback: "Kurs oddala cię od rywala, ale dłużej zostajesz w jego zasięgu. Porównaj, jak szybko ten sam kurs na pełnym żaglu daje oddech." },
        { label: "Zawróć po kontrę · pół żagla", helm: [[10, -18]], sail: 13,
          feedback: "Odwracasz burtę do rywala, lecz on nadal może strzelać. Przy wodzie pod pokładem ta wymiana opóźnia moment, w którym możesz spokojniej wybrać wodę." },
        { label: "Odejdź · pełny żagiel", helm: [[10, 0]], sail: 36,
          feedback: "Nabierasz prędkości i otwierasz dystans. Gdy ogień ustaje, najpierw opanuj wodę. Do wymiany wróć, gdy możesz znów poświęcić uwagę sterowi i działu." }
      ]
    },
    {
      question: "Obie burty mają kąt. Jak odbierzesz go galeonowi?",
      situation: "Płyniecie prawie równolegle. Galeon ma cztery działa na burtę, twój slup jedno. Obserwuj, dokąd przesunie się jego rufa.",
      own: [462, 325, 87, 18], foe: [475, 201, 90, 16], foeOrder: [0, 16], galleon: true,
      moves: [
        { label: "Zostań równolegle · pół żagla", helm: [[10, 0]], sail: 18,
          feedback: "Utrzymujesz kąt, ale duży okręt też go utrzymuje. W wymianie burta w burtę sama możliwość strzału daje ci mniej niż pozycja przy jego rufie." },
        { label: "Przejdź za rufę · pół żagla", helm: [[3.8, -25], [10, 0]], sail: 17,
          feedback: "Przez chwilę oddajesz własny kąt pod ogniem. Gdy mijasz rufę i prostujesz ster, łapiesz galeon prawą burtą, a on ma cię poza działami." },
        { label: "Skręć za rufę · pełny żagiel", helm: [[3.8, -25], [10, 0]], sail: 36,
          feedback: "Zanim odzyskasz kąt, podchodzisz niebezpiecznie blisko kadłuba. Z żaglem podniesionym do połowy dajesz galeonowi odpłynąć i zyskujesz miejsce na przejście za rufą." }
      ]
    }
  ];

  const statuses = {
    own: ["Tylko ty", "Cel w sektorze twoich dział."],
    foe: ["Tylko przeciwnik", "Jesteś w sektorze jego dział."],
    both: ["Obie załogi", "Oba statki mają cel w sektorze."],
    angle: ["Żadna załoga", "W zasięgu, poza sektorami dział."],
    far: ["Żadna załoga", "Poza zasięgiem."],
    close: ["Niebezpieczne zbliżenie", "Manewr przerwany przy ryzyku zderzenia."]
  };
  function ship([x, y, heading, speed]) {
    return { x, y, heading, speed };
  }
  function advance(current, rate, target) {
    const heading = current.heading + rate * STEP;
    const speed = current.speed + (target - current.speed) * STEP / 1.55;
    return {
      x: current.x + Math.sin(heading * DEG) * speed * STEP,
      y: current.y - Math.cos(heading * DEG) * speed * STEP,
      heading, speed
    };
  }
  function relative(degrees) {
    return ((degrees % 360 + 540) % 360) - 180;
  }
  function inspect(own, foe, galleon) {
    const dx = foe.x - own.x;
    const dy = foe.y - own.y;
    const distance = Math.hypot(dx, dy);
    const bearing = Math.atan2(dx, -dy) / DEG;
    const ownRel = relative(bearing - own.heading);
    const foeRel = relative(bearing + 180 - foe.heading);
    const ownArc = Math.abs(Math.abs(ownRel) - 90) <= GUN_HALF_ARC;
    const foeArc = Math.abs(Math.abs(foeRel) - 90) <= GUN_HALF_ARC;
    const inRange = distance <= GUN_RANGE;
    const close = distance < (galleon ? 41 : 26);
    const ownShot = ownArc && inRange && !close;
    const foeShot = foeArc && inRange && !close;
    const kind = close ? "close" : !inRange ? "far" : ownShot && foeShot ? "both" :
      ownShot ? "own" : foeShot ? "foe" : "angle";
    return { own, foe, kind, ownShot, foeShot, ownSide: Math.sign(ownRel), foeSide: Math.sign(foeRel) };
  }
  function simulate(scene, move) {
    let own = ship(scene.own);
    let foe = ship(scene.foe);
    const path = [inspect(own, foe, scene.galleon)];
    for (let frame = 0; frame < FRAMES; frame += 1) {
      const order = move.helm.find(([until]) => frame * STEP < until);
      own = advance(own, order[1], move.sail);
      foe = advance(foe, ...scene.foeOrder);
      const sample = inspect(own, foe, scene.galleon);
      path.push(sample);
      if (sample.kind === "close") break;
    }
    return path;
  }
  const scenarios = scenes.map(scene => {
    const paths = scene.moves.map(move => simulate(scene, move));
    const samples = paths.flat();
    const points = samples.flatMap(sample => [sample.own, sample.foe]);
    const box = {
      left: Math.min(...points.map(point => point.x)),
      right: Math.max(...points.map(point => point.x)),
      top: Math.min(...points.map(point => point.y)),
      bottom: Math.max(...points.map(point => point.y))
    };
    return { ...scene, paths, box, opening: paths[0][0] };
  });

  let pauseActiveExercise = null;

  function createExercise(root, active) {
    const field = name => root.querySelector('[data-field="' + name + '"]');
    const moveButtons = Array.from(root.querySelectorAll("[data-move]"));
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const playback = root.querySelector(".st-playback");
    const result = root.querySelector(".st-result");
    const playButton = root.querySelector("[data-action='play']");
    const timeRange = root.querySelector(".st-time");
    const timeOutput = root.querySelector("output");
    const timeline = root.querySelector(".st-timeline");

    let moveIndex = null;
    let currentFrame = 0;
    let frameLimit = FRAMES;
    let frameCursor = 0;
    let playing = false;
    let animationId = 0;
    let lastTime = 0;
    let lastStatus = "";
    let dimensions = null;
    const palette = readPalette();

    function path() { return moveIndex === null ? null : active.paths[moveIndex]; }
    function sample() { return path()?.[currentFrame] ?? active.opening; }

    function refreshReadout() {
      const current = sample();
      const [label, defaultReason] = statuses[current.kind];
      const reason = current.kind === "own"
        ? "Cel na twojej " + (current.ownSide > 0 ? "prawej" : "lewej") + " burcie."
        : defaultReason;
      if (lastStatus !== label + reason) {
        field("sight").textContent = label;
        field("reason").textContent = reason;
        lastStatus = label + reason;
      }
      if (moveIndex !== null) {
        const time = timeFormat.format(currentFrame * STEP) + " s";
        timeOutput.textContent = time;
        timeRange.value = currentFrame;
        timeRange.setAttribute("aria-valuetext", time + ". Kąt do strzału: " + label);
      }
    }
    function render() {
      refreshReadout();
      draw();
    }

    function updatePlayback() {
      playback.hidden = moveIndex === null;
      const route = path();
      if (!route) {
        result.hidden = true;
        return;
      }
      const atEnd = currentFrame === frameLimit;
      playButton.textContent = playing ? "Pauza" : atEnd ? "Odtwórz ponownie" : "Odtwórz";
      result.hidden = !atEnd;
      if (!atEnd) return;
      const seconds = kind => timeFormat.format(route.slice(0, -1).filter(point => point.kind === kind).length * STEP) + " s";
      field("totals").textContent = "Tylko ty " + seconds("own") + " · Obie załogi " + seconds("both") + " · Tylko przeciwnik " + seconds("foe");
      field("feedback").textContent = active.moves[moveIndex].feedback;
    }
    function makeTimeline() {
      timeline.replaceChildren();
      const route = path();
      if (!route) return;
      const groups = [];
      for (const point of route.slice(0, -1)) {
        const last = groups.at(-1);
        if (last?.kind === point.kind) last.length += 1;
        else groups.push({ kind: point.kind, length: 1 });
      }
      if (route.at(-1).kind === "close") {
        groups.at(-1).length -= 1;
        groups.push({ kind: "close", length: 1 });
      }
      for (const group of groups) {
        const segment = document.createElement("span");
        segment.dataset.kind = group.kind;
        segment.style.flexGrow = group.length;
        timeline.append(segment);
      }
    }
    function updateChoices() {
      moveButtons.forEach((button, index) => {
        button.textContent = active.moves[index].label;
        button.setAttribute("aria-pressed", index === moveIndex);
      });
      frameLimit = path() ? path().length - 1 : FRAMES;
      timeRange.max = frameLimit;
      makeTimeline();
      render();
      updatePlayback();
    }
    function stop() {
      cancelAnimationFrame(animationId);
      playing = false;
      lastTime = 0;
      if (pauseActiveExercise === pausePlayback) pauseActiveExercise = null;
    }
    function pausePlayback() {
      stop();
      updatePlayback();
    }
    function tick(now) {
      if (!playing) return;
      if (lastTime) {
        frameCursor = Math.min(frameLimit, frameCursor + Math.min(60, now - lastTime) * 1.55 / (STEP * 1000));
        currentFrame = Math.floor(frameCursor);
      }
      lastTime = now;
      render();
      if (currentFrame < frameLimit) animationId = requestAnimationFrame(tick);
      else {
        stop();
        updatePlayback();
      }
    }
    function start() {
      if (!path()) return;
      pauseActiveExercise?.();
      pauseActiveExercise = pausePlayback;
      if (currentFrame >= frameLimit) frameCursor = currentFrame = 0;
      lastTime = 0;
      playing = true;
      animationId = requestAnimationFrame(tick);
      render();
      updatePlayback();
    }

    function rgba(rgb, opacity) {
      return "rgba(" + rgb.join(",") + "," + opacity + ")";
    }
    function readPalette() {
      const styles = getComputedStyle(root);
      const color = name => styles.getPropertyValue(name).trim().slice(1).match(/../g).map(hex => parseInt(hex, 16));
      return {
        own: color("--own"), foe: color("--foe"), chartInk: [220, 228, 194],
        background: color("--chart"), risk: color("--risk")
      };
    }
    function resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const density = Math.min(devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      const water = ctx.createLinearGradient(0, 0, width * .8, height);
      water.addColorStop(0, "rgba(60, 156, 142, .25)");
      water.addColorStop(.55, "rgba(40, 109, 105, .06)");
      water.addColorStop(1, "rgba(2, 31, 40, .32)");
      dimensions = { width, height, water };
      draw();
    }
    function line(a, b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    function circle(x, y, radius) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    function plotChart(width, height, water) {
      ctx.fillStyle = rgba(palette.background, 1);
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, width, height);

      const spacing = width < 400 ? 37 : 48;
      const firstX = (width % spacing) / 2;
      const firstY = (height % spacing) / 2;
      ctx.strokeStyle = rgba(palette.chartInk, .13);
      ctx.lineWidth = .75;
      ctx.beginPath();
      for (let x = firstX; x < width; x += spacing) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = firstY; y < height; y += spacing) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Short edge graduations keep the centre free for the exercise.
      ctx.strokeStyle = rgba(palette.chartInk, .4);
      ctx.beginPath();
      for (let x = firstX; x < width; x += spacing / 2) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 3.5);
        ctx.moveTo(x, height);
        ctx.lineTo(x, height - 3.5);
      }
      ctx.stroke();

      ctx.save();
      ctx.translate(width - 28, 37);
      ctx.fillStyle = rgba(palette.chartInk, .83);
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("N", 0, -17);
      ctx.strokeStyle = rgba(palette.chartInk, .41);
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, 2 * Math.PI);
      ctx.stroke();
      for (let point = 0; point < 4; point += 1) {
        const tip = point % 2 === 0 ? 14 : 11;
        ctx.beginPath();
        ctx.moveTo(0, -tip);
        ctx.lineTo(3, 0);
        ctx.lineTo(-3, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -tip);
        ctx.lineTo(0, 0);
        ctx.lineTo(-3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
      ctx.restore();
    }
    function drawSectors(pos, heading, radius, color, side, enemy) {
      ctx.save();
      ctx.setLineDash(enemy ? [4, 4] : []);
      for (const direction of [-1, 1]) {
        const axis = (heading + direction * 90 - 90) * DEG;
        const half = GUN_HALF_ARC * DEG;
        const active = side === direction;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.arc(pos.x, pos.y, radius, axis - half, axis + half);
        ctx.closePath();
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.fillStyle = rgba(color, active ? .26 : .075);
        ctx.strokeStyle = rgba(color, active ? .91 : .46);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    function drawTrack(route, key, project, enemy) {
      const color = palette[key];
      ctx.save();
      ctx.lineCap = "round";
      function stroke(from, to, traversed) {
        if (from >= to) return;
        ctx.beginPath();
        for (let i = from; i <= to; i += 1) {
          const { x, y } = project(route[i][key]);
          if (i === from) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.setLineDash(enemy ? [6, 4] : []);
        ctx.strokeStyle = rgba(color, traversed ? .98 : .64);
        ctx.lineWidth = traversed ? 2.45 : 1.55;
        ctx.stroke();
      }
      stroke(currentFrame, route.length - 1, false);
      stroke(0, currentFrame, true);
      for (let i = 0; i < route.length; i += 40) {
        const { x, y } = project(route[i][key]);
        ctx.fillStyle = rgba(color, i <= currentFrame ? .85 : .49);
        circle(x, y, i === 0 ? 2 : 2.5);
      }
      ctx.restore();
    }
    function drawVessel(pos, heading, color, galleon) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(heading * DEG);
      const s = galleon ? 1.32 : 1;
      ctx.scale(s, s);
      ctx.lineJoin = "round";
      const ink = rgba(palette.background, 1);
      ctx.lineWidth = 2.7;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(8.5, -10, 8, 2);
      ctx.lineTo(6.6, 12);
      ctx.quadraticCurveTo(0, 14.8, -6.6, 12);
      ctx.lineTo(-8, 2);
      ctx.quadraticCurveTo(-8.5, -10, 0, -17);
      ctx.closePath();
      ctx.fillStyle = rgba(color, 1);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(color, 1);
      ctx.stroke();

      // Bow chevron, mast and transverse yard remain legible at map-symbol size.
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(0, -13.6);
      ctx.lineTo(3.4, -7);
      ctx.lineTo(0, -8.4);
      ctx.lineTo(-3.4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      line({ x: 0, y: -5.8 }, { x: 0, y: 7 });
      line({ x: -4.7, y: -3.2 }, { x: 4.7, y: -3.2 });
      circle(0, -2.4, 1.6);
      line({ x: -4.8, y: 9.5 }, { x: 4.8, y: 9.5 });
      ctx.lineWidth = 1.8;
      const gunPositions = galleon ? [-4.3, -.7, 2.9, 6.5] : [1.5];
      for (const offset of gunPositions) {
        line({ x: -8.3, y: offset }, { x: -5, y: offset });
        line({ x: 5, y: offset }, { x: 8.3, y: offset });
      }
      ctx.restore();
    }
    function drawAim(from, to, color, offset) {
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (distance < 37) return;
      const dx = (to.x - from.x) / distance;
      const dy = (to.y - from.y) / distance;
      ctx.save();
      ctx.strokeStyle = rgba(color, .95);
      ctx.fillStyle = rgba(color, .95);
      ctx.lineWidth = 1.75;
      ctx.setLineDash([6, 3]);
      const end = { x: to.x - 19 * dx - offset * dy, y: to.y - 19 * dy + offset * dx };
      line({ x: from.x + 15 * dx - offset * dy, y: from.y + 15 * dy + offset * dx }, end);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(end.x - 6 * dx - 3 * dy, end.y - 6 * dy + 3 * dx);
      ctx.lineTo(end.x - 6 * dx + 3 * dy, end.y - 6 * dy - 3 * dx);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    function drawCourse(pos, heading, speed, color, enemy) {
      const bearing = heading * DEG;
      const length = 28 + Math.min(speed, 29) * .9;
      const dx = Math.sin(bearing);
      const dy = -Math.cos(bearing);
      const end = { x: pos.x + length * dx, y: pos.y + length * dy };
      ctx.save();
      ctx.strokeStyle = rgba(color, .94);
      ctx.lineWidth = 1.7;
      ctx.setLineDash(enemy ? [6, 4] : []);
      line({ x: pos.x + 16 * dx, y: pos.y + 16 * dy }, end);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(end.x - 7 * dx - 4 * dy, end.y - 7 * dy + 4 * dx);
      ctx.lineTo(end.x, end.y);
      ctx.lineTo(end.x - 7 * dx + 4 * dy, end.y - 7 * dy - 4 * dx);
      ctx.stroke();
      ctx.restore();
    }
    function draw() {
      if (!dimensions) return;
      const { width, height, water } = dimensions;
      const { left, right, top, bottom } = active.box;
      const inset = Math.min(width * .13, 64);
      const scale = Math.min((width - 2 * inset) / (right - left), (height - 75) / (bottom - top), 1.35);
      const project = point => ({
        x: width / 2 + (point.x - (left + right) / 2) * scale,
        y: height / 2 + (point.y - (top + bottom) / 2) * scale
      });
      const current = sample();
      const route = path();
      const next = route?.[currentFrame + 1];
      // Draw between physics samples without changing shot windows or maneuver scores.
      function pose(key) {
        const from = current[key];
        if (!next) return from;
        const part = frameCursor - currentFrame;
        const to = next[key];
        return {
          x: from.x + (to.x - from.x) * part,
          y: from.y + (to.y - from.y) * part,
          heading: from.heading + (to.heading - from.heading) * part
        };
      }
      const ownPose = pose("own");
      const foePose = pose("foe");
      const own = project(ownPose);
      const foe = project(foePose);
      plotChart(width, height, water);
      drawSectors(foe, foePose.heading, GUN_RANGE * scale, palette.foe, current.foeShot ? current.foeSide : 0, true);
      drawSectors(own, ownPose.heading, GUN_RANGE * scale, palette.own, current.ownShot ? current.ownSide : 0, false);
      if (route) {
        drawTrack(route, "foe", project, true);
        drawTrack(route, "own", project, false);
      } else {
        drawCourse(foe, current.foe.heading, current.foe.speed, palette.foe, true);
        drawCourse(own, current.own.heading, current.own.speed, palette.own, false);
      }
      if (current.ownShot) drawAim(own, foe, palette.own, current.foeShot ? 5 : 0);
      if (current.foeShot) drawAim(foe, own, palette.foe, current.ownShot ? 5 : 0);
      if (current.kind === "close") {
        ctx.beginPath();
        ctx.arc((own.x + foe.x) / 2, (own.y + foe.y) / 2, 28, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(palette.risk, .95);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawVessel(foe, foePose.heading, palette.foe, active.galleon);
      drawVessel(own, ownPose.heading, palette.own, false);
    }

    const chapterId = root.closest(".chapter").id;
    field("question").textContent = active.question;
    field("situation").textContent = active.situation;
    field("foe").textContent = active.galleon ? "Galeon przeciwnika" : "Slup przeciwnika";
    const caption = root.querySelector("figcaption");
    caption.id = chapterId + "-legenda";
    canvas.setAttribute("aria-label", "Mapa taktyczna pokazująca pozycje statków i sektory ostrzału");
    canvas.setAttribute("aria-describedby", caption.id);
    timeRange.id = chapterId + "-czas";
    timeOutput.setAttribute("for", timeRange.id);
    root.querySelector(".st-scrub label").htmlFor = timeRange.id;

    moveButtons.forEach((button, index) => button.addEventListener("click", () => {
      stop();
      moveIndex = index;
      currentFrame = reducedMotion.matches ? active.paths[index].length - 1 : 0;
      frameCursor = currentFrame;
      updateChoices();
      if (!reducedMotion.matches) start();
    }));
    playButton.addEventListener("click", () => {
      if (playing) pausePlayback();
      else start();
    });
    timeRange.addEventListener("input", () => {
      stop();
      currentFrame = Number(timeRange.value);
      frameCursor = currentFrame;
      render();
      updatePlayback();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && playing) pausePlayback();
    });

    updateChoices();
    resize();
    new ResizeObserver(resize).observe(canvas);
  }

  const root = document.querySelector("[data-scenario]");
  root.innerHTML = `
    <div class="exercise-brief">
      <p class="eyebrow exercise-kicker">Ćwiczenie</p>
      <h2 class="helm-question" data-field="question"></h2>
      <p data-field="situation"></p>
      <div class="st-choices" role="group" aria-label="Wybierz manewr">
        <button class="button exercise-choice" type="button" aria-pressed="false" data-move="0"></button>
        <button class="button exercise-choice" type="button" aria-pressed="false" data-move="1"></button>
        <button class="button exercise-choice" type="button" aria-pressed="false" data-move="2"></button>
      </div>
    </div>
    <figure class="st-chart">
      <canvas role="img"></canvas>
      <figcaption class="st-map-caption">
        <span class="st-key"><span class="st-key-line st-you-key" aria-hidden="true"></span>Twój slup</span>
        <span class="st-key"><span class="st-key-line st-foe-key" aria-hidden="true"></span><span data-field="foe"></span></span>
        <span class="st-key"><span class="st-key-sector" aria-hidden="true"></span>Sektor dział</span>
      </figcaption>
    </figure>
    <div class="exercise-controls">
      <div class="st-now" aria-live="polite">
        <span class="st-status-label">Kąt do strzału</span>
        <strong data-field="sight"></strong>
        <span class="st-reason" data-field="reason"></span>
      </div>
      <section class="st-playback" aria-label="Przebieg wybranego manewru" hidden>
        <div class="st-player">
          <button class="button playback-button" data-action="play" type="button"></button>
          <div class="st-scrub">
            <label>Czas symulacji <output></output></label>
            <div class="st-timeline" aria-hidden="true"></div>
            <input class="st-time" type="range" min="0" max="200" value="0" step="1">
          </div>
        </div>
        <div class="st-result" aria-live="polite" hidden>
          <p class="st-totals" data-field="totals"></p>
          <p data-field="feedback"></p>
        </div>
      </section>
    </div>`;
  createExercise(root, scenarios[Number(root.dataset.scenario)]);
})();
