(() => {
  "use strict";

  // The barrel of each broadside gun crosses the x axis. Bow points north.
  const hull = new Path2D("M0 -34 C7 -28 13 -15 14 -1 Q15 15 11 28 Q2 35 -10 29 Q-16 17 -14 -1 C-13 -16 -6 -30 0 -34Z");
  const deck = new Path2D("M0 -29 Q12 -13 11 4 L9 26 Q0 30 -9 26 L-11 5 Q-12 -14 0 -29Z");
  const stern = new Path2D("M-12 12 Q0 14 12 12 L10 27 Q1 32 -10 27Z");
  const planks = new Path2D("M-7 -26L-7 28 M-3 -30L-3 29 M2 -30L2 29 M7 -23L7 29 M-11 2L-7 2 M-3 -19L2 -19 M2 6L7 6 M-7 20L-3 20");
  const ropes = new Path2D("M0 -41L-12 3L-2 -8L13 3L0 -41 M-11 8L-5 19 M12 8L6 19");
  const rim = new Path2D("M-10 27Q-15 9 -12 -9 M-10 -16Q-6 -27 0 -32 M3 -28Q11 -15 12 -5");
  const cannons = new Path2D("M-9 -1L-14 -2L-18 -1.6L-18 1.6L-14 2L-9 1Z M9 -1L14 -2L18 -1.6L18 1.6L14 2L9 1Z");
  const spars = new Path2D("M0 -44L0 -21 M-14 -10L14 -6");
  const gunCarriages = new Path2D("M-12 -2L-7 -3L-6 2L-12 3Z M12 -2L7 -3L6 2L12 3Z");
  const handles = new Path2D("M-3.6 16L3.6 18 M-4 23Q0 21 4 23");
  const gunHighlights = new Path2D("M-18 -1L-15 -1 M15 -1L18 -1");
  const harpoons = new Path2D("M-7 -16L-10 -25 M7 -16L10 -25");
  const yard = new Path2D("M-14.4 -.45L14.4 -.45");
  const stripe = new Path2D("M-11 -1L-7 -1L-1 16L-5 16Z");

  function drawSloop(ctx, { x, y, heading, length, enemy = false, sail = 1, time = 0 }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(length / 76, length / 76);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const ink = "#263b38";
    const trim = enemy ? "#efa48d" : "#b3ead4";
    const fill = (path, color) => { ctx.fillStyle = color; ctx.fill(path); };
    const stroke = (path, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(path);
    };
    const deckDot = (cx, cy, radius, color) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    };

    ctx.save();
    ctx.translate(1.7, 2);
    fill(hull, "rgba(8,38,41,.52)");
    ctx.restore();
    fill(hull, "#664530");
    stroke(hull, ink, 2);
    fill(deck, "#cf9c64");
    ctx.save();
    ctx.clip(deck);
    stroke(planks, "#916344", .7);
    ctx.restore();
    fill(stern, "#b38051");
    stroke(stern, "#80583d", 1.2);
    stroke(rim, trim, 1.1);
    deckDot(-7, -16, 1.9, "#745736");
    deckDot(7, -16, 1.9, "#745736");
    stroke(harpoons, "#374746", 1.65);
    // The aft wheel and two handles of the capstan are visible behind the mast.
    deckDot(0, 17, 2.8, "#634935");
    stroke(handles, "#ead098", 1.3);
    stroke(ropes, "rgba(61,56,41,.65)", .7);
    fill(gunCarriages, "#714a31");
    fill(cannons, "#334344");
    stroke(cannons, "#182e31", .9);
    stroke(gunHighlights, "#a6aa98", .8);
    stroke(spars, ink, 2.3);
    stroke(spars, "#bb915f", 1.1);

    // From above, the amount of canvas exposed is visible in the belly of the single square sail.
    const drop = Math.max(0, Math.min(1, sail));
    const billow = 1.8 + drop * (9 + .55 * Math.sin(time * 2.4));
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(.14);
    const canvas = new Path2D();
    canvas.moveTo(-14.2, 0);
    canvas.quadraticCurveTo(0, -1.2, 14.2, 0);
    canvas.lineTo(12, billow * .63);
    canvas.quadraticCurveTo(2, billow * 1.46, -11.8, billow * .70);
    canvas.closePath();
    fill(canvas, enemy ? "#cc6d54" : "#9ed5bd");
    stroke(canvas, ink, 1.05);
    ctx.save();
    ctx.clip(canvas);
    const seams = new Path2D();
    for (const pos of [-8, -3, 3, 8]) {
      seams.moveTo(pos, 0);
      seams.quadraticCurveTo(pos + 1.2, billow / 2, pos - .65, billow);
    }
    stroke(seams, enemy ? "#f3ad7c" : "#d9ecd0", .85);
    if (enemy) fill(stripe, "#934f40");
    ctx.restore();
    stroke(yard, "#ead39a", 1.0);
    ctx.restore();
    deckDot(0, -8, 2.0, ink);
    deckDot(-.35, -8.45, .8, "#f1d299");
    ctx.restore();
  }

  window.atlasShips = { drawSloop };
})();
