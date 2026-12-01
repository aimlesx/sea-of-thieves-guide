(() => {
  "use strict";

  const root = document.querySelector("[data-lesson]");
  const lesson = window.atlasLessons[root.dataset.lesson];
  const frames = lesson.frames || [];
  const lastStep = Math.max(0, frames.length - 1);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Each situation retains the last choice and where the reader stopped.
  const attempts = lesson.variants.map(() => ({ choice: null, progress: 0 }));
  let variant = 0;
  let animationId = null;
  let lastTime = null;

  root.innerHTML = `
    <div class="exercise-brief decision-intro">
      <p class="eyebrow exercise-kicker">Ćwiczenie</p>
      <h2 class="decision-question"></h2>
      <div class="variant-options" role="group" aria-label="Wybierz sytuację"></div>
      <p class="decision-situation"></p>
      <fieldset class="decision-choice-set"><legend>Twoja decyzja</legend><div class="st-choices"></div></fieldset>
    </div>
    <figure class="decision-figure">
      <div class="decision-board" aria-hidden="true"></div>
      <figcaption class="decision-caption"></figcaption>
    </figure>
    <div class="exercise-controls decision-controls">
      <div class="decision-player st-player" hidden>
        <button type="button" class="button playback-button" data-action="play"></button>
        <div class="st-scrub">
          <label for="przebieg">Przebieg <output for="przebieg" aria-live="off"></output></label>
          <input id="przebieg" class="st-time" type="range" min="0" step="0.01" value="0">
        </div>
      </div>
      <div class="decision-outcome" aria-live="polite" aria-atomic="true"></div>
      <div class="attempt-actions" hidden>
        <button class="text-button" type="button" data-action="other"></button>
        <button class="text-button" type="button" data-action="reset">Powtórz tę próbę</button>
      </div>
      <details class="attempt-comparison" hidden>
        <summary>Porównaj oba warianty</summary>
        <p>Co zauważyłeś i dlaczego ten szczegół zmienia twoją decyzję?</p>
        <p class="comparison-frame"></p>
        <dl></dl>
      </details>
    </div>`;

  const find = selector => root.querySelector(selector);
  const board = find(".decision-board");
  const caption = find(".decision-caption");
  const scene = find(".decision-situation");
  const outcome = find(".decision-outcome");
  const playback = find(".decision-player");
  const range = find("input");
  const play = find('[data-action="play"]');
  const other = find('[data-action="other"]');
  const reset = find('[data-action="reset"]');
  const comparison = find(".attempt-comparison");
  const comparisonList = comparison.querySelector("dl");
  const actions = find(".attempt-actions");
  find(".decision-question").textContent = lesson.question;
  range.max = lastStep;

  function buttons(container, labels, className, action) {
    return labels.map((label, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.textContent = label;
      button.addEventListener("click", event => action(index, event));
      container.append(button);
      return button;
    });
  }

  function stop() {
    cancelAnimationFrame(animationId);
    animationId = null;
    lastTime = null;
  }

  function sceneState() {
    const { choice, progress } = attempts[variant];
    return { variant, choice, progress, step: Math.floor(progress) };
  }

  function updateComparison() {
    const ready = attempts.every(attempt => attempt.choice !== null);
    comparison.hidden = !ready;
    if (!ready) {
      comparison.open = false;
      return;
    }
    if (!comparison.open) return;
    const step = Math.floor(attempts[variant].progress);
    find(".comparison-frame").textContent = frames.length ? "Obie próby na etapie „" + frames[step] + "”" : "";
    const items = attempts.map(({choice}, index) => {
      const row = document.createElement("div");
      const title = document.createElement("dt");
      const detail = document.createElement("dd");
      title.textContent = lesson.variants[index].label + " · " + lesson.choices[choice];
      detail.textContent = frames.length ? lesson.caption(index, choice, step) : lesson.result(index, choice);
      row.append(title, detail);
      return row;
    });
    comparisonList.replaceChildren(...items);
  }

  function render() {
    const state = sceneState();
    const { choice, step, progress } = state;
    const answered = choice !== null;
    const finished = answered && step === lastStep;
    variantButtons.forEach((button, index) => button.setAttribute("aria-pressed", index === variant));
    choiceButtons.forEach((button, index) => button.setAttribute("aria-pressed", index === choice));
    scene.textContent = lesson.variants[variant].situation;
    caption.textContent = lesson.caption(variant, choice, step);
    lesson.render(board, state);
    lesson.animate?.(board, state);
    playback.hidden = !answered || lastStep === 0;
    range.value = progress.toFixed(2);
    const frame = frames[step] || "";
    find("output").textContent = frame;
    range.setAttribute("aria-valuetext", frame + ". " + caption.textContent);
    play.textContent = animationId !== null ? "Pauza" : finished ? "Odtwórz ponownie" : "Odtwórz";
    const feedback = finished ? lesson.result(variant, choice) : "";
    if (outcome.textContent !== feedback) outcome.textContent = feedback;
    actions.hidden = !answered;
    other.textContent = "Zmień sytuację · " + lesson.variants[1 - variant].label;
    updateComparison();
  }

  function advance(now) {
    const attempt = attempts[variant];
    const previousStep = Math.floor(attempt.progress);
    const elapsed = lastTime === null ? 0 : Math.min(now - lastTime, 80);
    attempt.progress = Math.min(lastStep, attempt.progress + elapsed / (lesson.stageDuration || 2200));
    lastTime = now;
    if (attempt.progress === lastStep) stop();
    else animationId = requestAnimationFrame(advance);

    if (previousStep !== Math.floor(attempt.progress)) render();
    else {
      lesson.animate?.(board, sceneState());
      range.value = attempt.progress.toFixed(2);
    }
  }

  function start() {
    stop();
    if (attempts[variant].progress === lastStep) attempts[variant].progress = 0;
    animationId = requestAnimationFrame(advance);
    render();
  }

  function choose(index, event) {
    stop();
    attempts[variant] = { choice: index, progress: reducedMotion.matches ? lastStep : 0 };
    if (lastStep && !reducedMotion.matches) start();
    else render();
    if (event.detail && !reducedMotion.matches) {
      const bounds = board.getBoundingClientRect();
      const visible = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
      if (visible < .8 * Math.min(innerHeight, bounds.height)) {
        board.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    }
  }

  function changeVariant(index) {
    stop();
    variant = index;
    render();
  }

  const variantButtons = buttons(find(".variant-options"), lesson.variants.map(v => v.label), "variant-option", changeVariant);
  const choiceButtons = buttons(find(".st-choices"), lesson.choices, "button exercise-choice", choose);
  play.addEventListener("click", () => {
    if (animationId === null) start();
    else { stop(); render(); }
  });
  range.addEventListener("input", () => {
    stop();
    attempts[variant].progress = Number(range.value);
    render();
  });
  // Pointer scrubbing can inspect a moving detail. Arrow keys visit the named stages.
  range.addEventListener("keydown", event => {
    const forwards = event.key === "ArrowRight" || event.key === "ArrowUp";
    const backwards = event.key === "ArrowLeft" || event.key === "ArrowDown";
    if (!forwards && !backwards) return;
    event.preventDefault();
    stop();
    const attempt = attempts[variant];
    attempt.progress = forwards ? Math.min(lastStep, Math.floor(attempt.progress) + 1)
      : Math.max(0, Math.ceil(attempt.progress) - 1);
    render();
  });
  other.addEventListener("click", () => {
    changeVariant(1 - variant);
    variantButtons[variant].focus();
  });
  reset.addEventListener("click", () => {
    stop();
    attempts[variant] = { choice: null, progress: 0 };
    render();
    variantButtons[variant].focus();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && animationId !== null) {
      stop();
      attempts[variant].progress = lastStep;
      render();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && animationId !== null) { stop(); render(); }
  });
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", render);
  comparison.addEventListener("toggle", updateComparison);
  render();
})();
