(() => {
  "use strict";

  const atlas = (window.atlasLessons ||= {});
  // Render the painted scenery once; only the bilge, actor and ship motion
  // change as the reader moves through the exercise.
  const width = 640;
  const height = 328;
  const pixelScale = 2;
  const palette = { own: "#97e7ce", foe: "#fa9e81", foam: "#c5eadd", brass: "#e5bd75" };
  const views = new WeakMap();
  const cachedPaint = new Map();

  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t) { const v = clamp(t); return v * v * (3 - 2 * v); }

  function path(ctx, shape, color, edge, weight = 1) {
    const p = new Path2D(shape);
    if (color) { ctx.fillStyle = color; ctx.fill(p); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(p); }
  }
  function line(ctx, shape, edge, weight) { path(ctx, shape, null, edge, weight); }
  function oval(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function gradient(ctx, top, bottom, ...stops) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    for (let i = 0; i < stops.length; i++) fill.addColorStop(i / (stops.length - 1), stops[i]);
    return fill;
  }
  function cached(name, paint) {
    if (!cachedPaint.has(name)) {
      const canvas = document.createElement("canvas");
      canvas.width = width * pixelScale;
      canvas.height = height * pixelScale;
      const ctx = canvas.getContext("2d");
      ctx.scale(pixelScale, pixelScale);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      paint(ctx);
      cachedPaint.set(name, canvas);
    }
    return cachedPaint.get(name);
  }
  function stamp(ctx, name, paint) {
    ctx.drawImage(cached(name, paint), 0, 0, width, height);
  }

  function plate(board, kind, metrics) {
    let view = views.get(board);
    if (view?.kind !== kind || !board.contains(view.canvas)) {
      const panel = document.createElement("div");
      panel.className = "crew-plate";
      const canvas = document.createElement("canvas");
      canvas.className = "crew-illustration";
      canvas.width = width * pixelScale;
      canvas.height = height * pixelScale;
      panel.append(canvas);
      if (kind === "zaloga") {
        const legend = document.createElement("div");
        legend.className = "crew-map-key";
        for (const name of ["Twój slup", "Drugi slup", "Kurs początkowy"]) {
          const label = document.createElement("span");
          label.textContent = name;
          legend.append(label);
        }
        panel.append(legend);
      }
      const dl = document.createElement("dl");
      dl.className = "crew-readouts";
      const readings = metrics.map(([label]) => {
        const group = document.createElement("div");
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        group.append(dt, dd);
        dl.append(group);
        return dd;
      });
      panel.append(dl);
      board.replaceChildren(panel);
      const ctx = canvas.getContext("2d");
      ctx.scale(pixelScale, pixelScale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      view = { kind, canvas, ctx, readings };
      views.set(board, view);
    }
    metrics.forEach(([, value], i) => { view.readings[i].textContent = value; });
    return view;
  }

  // Fractions of the hold are illustrative. One bucket takes one interval;
  // the plank seals the breach after two uninterrupted intervals.
  const inflow = 9;
  const bucket = 42;
  const scoopEnd = .25;
  const startingWater = [25, 86];

  function waterDuringBailing(start, intake, phase) {
    const available = Math.min(bucket, start + intake * scoopEnd);
    const scooped = available * ease((phase - .04) / (scoopEnd - .04));
    return Math.max(0, start + intake * phase - scooped);
  }

  function holdState(variant, choice, step) {
    const start = startingWater[variant];
    const initial = { water: start, hole: "Otwarta", action: "Obserwujesz przeciek." };
    if (choice === null || step === 0) return initial;

    if (choice === 0) {
      const afterBucket = waterDuringBailing(start, inflow, 1);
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

  function seascape(ctx) {
    ctx.fillStyle = gradient(ctx, 0, 220, "#314b5d", "#8ba6a2", "#e7c89a");
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(99, 164, 3, 99, 164, 170);
    glow.addColorStop(0, "rgba(255,215,154,.55)");
    glow.addColorStop(1, "rgba(255,215,154,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 310, 220);
    oval(ctx, 95, 169, 16, 16, "#f5d6a0");
    // Broken cloud banks and distant stacks keep the horizon behind the ship.
    path(ctx, "M0 56 Q24 49 48 53 Q51 39 70 40 Q79 26 98 32 Q109 33 120 48 Q140 45 150 56 L190 64 Q127 65 80 61 L0 65Z M460 73 Q482 66 501 67 Q520 48 538 54 Q554 47 572 59 Q596 57 607 65 L640 68 L640 81Z", "#bdc0b466");
    path(ctx, "M0 168 L11 167 20 154 29 152 33 138 44 131 55 142 58 154 76 161 84 171 131 181 0 186Z M459 184 L510 177 528 160 538 163 548 147 559 138 572 143 589 168 603 171 613 153 624 159 635 173 640 174 640 190Z", "#637c79");
    path(ctx, "M0 179 L24 173 37 150 44 145 41 166 53 176 74 178 107 185 0 189Z M505 182 L536 170 549 151 557 148 551 168 559 176 574 181 600 181 640 170 640 190Z", "#516d65");
    ctx.fillStyle = gradient(ctx, 183, height, "#65a89e", "#326f73", "#173e50");
    ctx.fillRect(0, 184, width, height - 184);
    path(ctx, "M14 179Q25 169 39 166Q31 165 27 168Q32 162 42 160Q35 157 27 159Q38 151 47 157Q50 148 58 147Q55 152 51 157Q62 154 66 158Q58 157 53 161Q61 161 65 167Q57 163 50 163Q44 172 43 181Z", "#506e68");
    path(ctx, "M583 181Q588 168 591 159Q585 157 580 161Q581 155 587 154Q583 150 579 151Q586 147 593 153Q598 146 604 148Q599 151 597 154Q606 151 611 157Q604 155 598 158Q605 158 607 164Q602 161 596 160Q590 171 588 183Z", "#526f68");
    // Quiet broken reflections rendered once, also visible on a frozen frame.
    for (let i = 0; i < 128; i++) {
      const x = (i * 197 + 11) % width;
      const y = 185 + (i * 53 % 145);
      const w = 3 + (y - 184) * .12 * ((i % 5 + 2) / 4);
      line(ctx, 'M' + x + ' ' + y + 'q' + w + ' -2 ' + (w * 2) + ' 0', i % 4 === 0 ? "#b9d1ad66" : "#b2ddd12b", 1 + (y - 184) / 130);
    }
  }

  const hull = "M67 155 Q113 179 178 183 L363 185 Q389 177 410 170 L566 154 L555 214 Q545 251 504 268 Q436 309 236 300 Q160 297 124 269 Q94 240 79 200Z";
  const opening = "M105 201 Q143 205 186 203 L370 204 L411 186 L549 175 L541 211 Q529 244 497 256 Q426 294 242 288 Q177 286 141 263 Q119 245 105 201Z";
  const cabinFloor = "M388 214 L539 201";
  function barrel(ctx, x, y, scale) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    path(ctx, "M-9 -18 Q0 -22 9 -18 Q15 -8 10 5 Q0 9 -11 5 Q-14 -7 -9 -18Z", gradient(ctx, -20, 7, "#b9824b", "#9d693a", "#654328"), "#44362a", 1.4);
    for (const dx of [-5, 1, 7]) line(ctx, 'M' + dx + ' -17q2 12 0 20', "#6b432a", .8);
    line(ctx, "M-10 -15Q0 -11 10 -15 M-12 0Q0 4 11 0", "#35464a", 3);
    oval(ctx, 0, -18, 8.5, 2.4, "#c89a60");
    ctx.restore();
  }

  function hullPainting(ctx) {
    const wood = "#594530", lightWood = "#c39a68";
    // A single mast, crow's nest, shrouds, broadside gun and aft helm.
    line(ctx, "M36 143 L131 186", wood, 5);
    line(ctx, "M34 140 L128 181", lightWood, 2);
    line(ctx, "M35 145 Q155 86 269 11 M268 10 Q338 96 451 166 M268 12 Q381 102 561 150", "#594e43", 1.6);
    path(ctx, "M266 9L271 9 287 185 277 188Z", "#795639", "#54402c");
    line(ctx, "M269 13L281 181", "#c89e6b", 1.5);
    path(ctx, "M265 10Q251 3 247 8Q231 15 219 9Q223 15 234 17Q245 19 252 14Q259 10 266 15Z", "#9f5044");
    path(ctx, "M255 32L280 30 277 39 262 42Z", wood, "#513c29");
    line(ctx, "M254 32 L281 30 M262 35 L274 34", "#c49b67", 1.6);
    // A reefed square sail on a braced yard, warm light on the windward folds.
    line(ctx, "M185 55 L352 40", wood, 5);
    line(ctx, "M184 53 L351 38", "#c5a475", 1.6);
    path(ctx, "M192 55Q258 53 344 41 Q340 69 353 106 Q328 93 305 105 Q286 115 259 108 Q238 105 216 117 Q212 86 192 55Z", gradient(ctx, 42, 116, "#d78d61", "#c36d4e", "#944d40"), "#704d3b", 1.5);
    path(ctx, "M212 55Q223 79 219 111 Q228 93 227 85 Q232 93 233 107 L241 105 Q234 75 225 53Z M276 50Q288 75 282 109 L299 105 Q299 82 291 48Z M323 43Q326 75 333 97 Q343 98 349 103 Q334 75 335 43Z", "#f2ae742e");
    line(ctx, "M194 56 Q262 52 343 42 M217 114 Q241 102 261 107 T306 103 T351 103 M247 52 Q261 82 257 104 M305 46 Q309 71 313 98", "#efb47a", 1.05);
    for (const x of [256, 265, 274]) {
      line(ctx, 'M269 40L' + (x + (x - 266) * 3) + ' 184', "#5c5443", 1);
    }
    for (let i = 0; i < 11; i++) {
      const t = (i + 1) / 12;
      line(ctx, 'M' + (269 - 39 * t) + ' ' + (40 + 144 * t) + 'l' + (71 * t) + ' -1', "#675a49", .95);
    }
    path(ctx, hull, gradient(ctx, 158, 304, "#96724a", "#523f30", "#392e2b"), "#342e2a", 2);
    path(ctx, opening, gradient(ctx, 176, 292, "#342f28", "#745038", "#684733", "#382f2a"));
    ctx.save(); ctx.clip(new Path2D(opening));
    for (let row = 0; row < 12; row++) {
      const y = 164 + row * 12;
      line(ctx, 'M85 ' + y + 'Q292 ' + (y + 22) + ' 557 ' + (y - 11), "#342e26", 1.6);
      for (let n = 0; n < 5; n++) {
        const x = 106 + n * 100 + (row % 2) * 42;
        line(ctx, 'M'+x+' '+(y+5)+'q18 2 38 1', "#bb89592e", 1);
      }
    }
    for (let x = 110; x < 547; x += 49) {
      line(ctx, 'M'+x+' 173Q'+(x+2)+' 246 '+(x+24)+' 290', "#392f27", 7);
      line(ctx, 'M'+(x+2)+' 173Q'+(x+4)+' 244 '+(x+26)+' 290', "#956c45", 2);
    }
    // The aft cabin is open at the sides. The opening is also the exit
    // through which the pirate at the map level can throw a bucket.
    path(ctx, "M405 187L450 180 449 194 406 200Z M458 179L503 175 504 190 459 194Z M511 174L550 170 546 187 511 189Z", gradient(ctx,170,200,"#a4b7a4","#689f95","#4e837d"), "#4f4431", 1.4);
    line(ctx, "M410 195l20 -2 M463 188l28 -3 M515 185l21 -2", "#acccb482", 1.2);
    // A lantern lights the enclosed bilge and brings the leak into view.
    const halo = ctx.createRadialGradient(255, 222, 1, 255, 224, 67);
    halo.addColorStop(0,"#ffc46d78"); halo.addColorStop(1,"#e78c2e00");
    ctx.fillStyle = halo; ctx.fillRect(181, 190, 145, 105);
    line(ctx, "M255 202V215", "#322d27", 1.4);
    path(ctx, "M251 216L258 216 259 225 251 225Z", "#ebba69", "#44382a", 1.3);
    line(ctx, "M251 215H259 M251 225H259 M254 216L255 224", "#504032", 1.3);
    barrel(ctx, 171, 264, .86); barrel(ctx, 185, 272, .86);
    barrel(ctx, 212, 280, .93);
    // Stairs climb aft from the lower deck to the map level.
    line(ctx, "M311 279L392 214 M325 279L405 213", "#49382b", 4);
    for (let i=0; i<10; i++) {
      const x = 316 + 8.1*i, y = 275 - 6.5*i;
      line(ctx, 'M'+x+' '+y+'l14 0', "#bd8b55", 3);
      line(ctx, 'M'+x+' '+(y+2)+'l14 0', "#4b3828", 1.3);
    }
    line(ctx, cabinFloor, "#3a3129", 5);
    line(ctx, cabinFloor, "#bd9362", 2);
    path(ctx, "M467 195l35 -3 8 3 -37 5Z", "#c4ab70", "#544631", 1.1);
    line(ctx, "M472 199v9 M504 197v7", wood, 2.8);
    ctx.restore();
    // Raised helm platform, open-sided aft awning and the sloop's transom.
    path(ctx, "M394 162 Q429 150 460 154 L455 164 406 177Z", "#92734f", "#59432f", 1.3);
    line(ctx, "M387 185L410 167 457 161", "#d4a875", 3);
    path(ctx, "M446 155Q492 145 556 142 L573 148 Q535 150 513 156 Q474 158 446 166Z", "#9b6b50", "#624c3a", 1.5);
    path(ctx, "M450 155Q503 147 558 143 L545 149 487 158Z", "#d3a075");
    line(ctx, "M461 153l-3 6 M489 150l-2 7 M520 146l-1 7 M550 144l-1 6", "#80583f", 1.7);
    line(ctx, "M466 161L466 180 M555 149L552 172", "#6b4d34", 3.2);
    path(ctx, "M64 151Q111 175 179 178L370 179 387 168 411 166 409 176 371 190 177 187Q117 182 74 166Z", "#8f653f", "#463629", 1.4);
    line(ctx, "M65 152Q118 177 178 179L370 180 M411 166L448 160", "#ddb881", 2.6);
    for (const x of [101,129,152,311,337,358]) {
      const y = x < 160 ? 166 + (x-100)*.18 : 180;
      line(ctx, 'M'+x+' '+y+'v-10', wood, 2.4);
    }
    line(ctx, "M101 155Q129 165 152 165 M311 170H358", "#896641", 2);
    // The ammunition barrels stand on the main deck beside the mast.
    ctx.save(); ctx.translate(314,175); ctx.scale(.77,.77);
    barrel(ctx, 0, 0, .8);
    path(ctx, "M-8 -11Q0 -8 8 -11L8 -2Q0 0 -8 -2Z", "#98503b");
    oval(ctx, -2,-6.5,1.3,1.3,"#d4c7a2"); oval(ctx,1,-6.5,1.3,1.3,"#d4c7a2");
    ctx.restore();
    // Looking straight into the near broadside: its muzzle faces the viewer.
    path(ctx, "M204 162L208 160 211 169 217 169 220 159 224 160 227 174 200 174Z", "#905f3d", "#513c2c", 1.5);
    oval(ctx, 203, 174, 3.7, 3.8, "#49382b");
    oval(ctx, 224, 174, 3.7, 3.8, "#49382b");
    oval(ctx, 203, 174, 1.3, 1.3, "#aa8354");
    oval(ctx, 224, 174, 1.3, 1.3, "#aa8354");
    path(ctx, "M208 155Q212 151 218 156L222 166Q214 173 205 166Z", "#44534e", "#303d39", 1.6);
    oval(ctx, 213, 158, 8.2, 8.4, "#3b4744");
    oval(ctx, 213, 157.5, 7.1, 7.15, "#9d9e86");
    oval(ctx, 213, 158.2, 5.45, 5.5, "#273b3a");
    line(ctx, "M208 154.5Q210 151 214 151.7", "#d0c8a8", 1.1);
    // Wheel and capstan are both above the map deck.
    line(ctx, "M426 164L425 147", "#6c5434", 3.3);
    ctx.save(); ctx.translate(425,148); ctx.scale(.68,1);
    ctx.strokeStyle = "#745733"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0,0,9,0,2*Math.PI); ctx.stroke();
    for (let i=0; i<8; i++) {
      const a=i*Math.PI/4;
      line(ctx, 'M0 0L'+(Math.cos(a)*12.6)+' '+(Math.sin(a)*12.6), "#795b36", 1.9);
    }
    oval(ctx,0,0,2.4,2.4,"#d1a96b"); ctx.restore();
    path(ctx, "M452 152v-8l6 -1 1 9Z", "#72573d"); line(ctx, "M448 143l15 -2", "#765e41", 2.2);
    line(ctx, hull, "#40342c", 2.1);
    line(ctx, opening, "#c0925e", 2.2);
    line(ctx, "M83 183Q109 240 144 267 Q184 296 245 296 Q430 305 500 264", "#bc8e5e", 1.7);
  }

  function locationOnRoute(points, t) {
    for (let i=1; i<points.length; i++) {
      const [end,x,y] = points[i];
      if (t <= end) {
        const [start,x0,y0] = points[i-1];
        const f = clamp((t-start)/(end-start));
        return [mix(x0,x,f), mix(y0,y,f)];
      }
    }
    return points.at(-1).slice(1);
  }
  // Standing positions follow the lower stairs and the open aft map deck.
  const bucketTrip = [[0,299,285],[.2,299,285],[.28,321,277],[.58,390,215],[.81,522,204],[1,522,204]];
  const returnTrip = [[0,522,204],[.33,390,215],[.69,321,277],[1,298,285]];

  function pirate(ctx, x, y, {direction, stride, crouch, reach, tool, pouring}) {
    ctx.save(); ctx.translate(x,y); ctx.scale(direction,1);
    const bend = crouch * 6;
    const foot = Math.sin(stride) * 3.2;
    const hipY = -13 + bend*.5;
    const shoulderY = -26 + bend;
    const reachX = 7 + reach * 9;
    const handY = shoulderY + 9 - reach * 11;
    line(ctx, 'M-2 '+hipY+'l'+(-2-foot)+' 7l'+(-1-foot*.4)+' '+(-hipY-9), "#2c3433", 4.7);
    line(ctx, 'M2 '+hipY+'l'+(3+foot)+' 6l'+(foot*.35)+' '+(-hipY-7), "#3c4038", 5);
    line(ctx, 'M'+(3+foot*1.35)+' -1l4 0 M'+(-5-foot*1.4)+' -2l3 0', "#342e2a", 3);
    path(ctx, 'M-5 '+shoulderY+'Q0 '+(shoulderY-3)+' 5 '+shoulderY+'L6 '+(hipY+1)+' -5 '+(hipY+1)+'Z', "#b95e43", "#503728", 1.2);
    line(ctx,'M-4 '+(hipY-1)+'l10 -1', "#d6a467", 2.4);
    line(ctx,'M-3 '+(shoulderY+2)+'q-4 6 1 11', "#cc9970", 3);
    line(ctx,'M4 '+(shoulderY+2)+'Q7 '+(shoulderY+9)+' '+reachX+' '+handY, "#e1b080", 3.5);
    const headY=shoulderY-5;
    oval(ctx,1,headY,4.6,5.3,"#dfab79");
    path(ctx, 'M-4 '+headY+'q-2 -8 6 -7q5 1 5 5l-8 1 -3 3Z', "#39423b");
    line(ctx,'M-5 '+(headY-1)+'l10 -2', "#c66e4d", 2);
    if (tool === "bucket") {
      ctx.save(); ctx.translate(reachX+1,handY+2); ctx.rotate(-pouring*1.9);
      line(ctx,"M-5 3q0 -9 8 -6q3 1 3 6", "#d0bf94", 1.2);
      path(ctx,"M-5 1Q0 3 6 1L4 10Q0 12 -3 10Z", "#a58054", "#433b2f", 1.3);
      line(ctx,"M-4 3Q0 5 5 3 M-3 8Q0 10 4 8", "#b9bca5", 1.6);
      ctx.restore();
    }
    ctx.restore();
  }

  function leak(ctx, progress, sealed) {
    if (sealed) return;
    path(ctx, "M275 241L282 245 277 249 285 252 278 254 281 261 272 256 274 252 270 250 275 247Z", "#201f1d", "#d0a478", 1.2);
    const spout = Math.sin(progress * 29);
    path(ctx, 'M277 250Q296 '+(238+2*spout)+' 306 '+(269+spout)+'Q291 '+(247+2*spout)+' 278 254Z', "#80d9cb");
    line(ctx, 'M280 250Q294 '+(242+spout)+' 304 265', "#d2f4d8", 1.6);
    for (let i=0; i<6; i++) {
      const t=(i/6+progress*2.9)%1;
      oval(ctx,296+14*t,250+30*t*t,1.15,1.65,"#a3ebd7");
    }
  }

  function bilgeWater(ctx, water, p) {
    if (water < .15) return;
    const surface = 292 - water * .89;
    ctx.save(); ctx.clip(new Path2D(opening));
    const wave = new Path2D();
    for (let x=96; x<=559; x+=4) {
      const waveY = surface + 1.2*Math.sin(x/12+p*8) + 1.1*Math.sin(x/35-p*5);
      if (x===96) wave.moveTo(x,waveY);
      else wave.lineTo(x,waveY);
    }
    const fillWave = new Path2D(wave);
    fillWave.lineTo(559,305); fillWave.lineTo(96,305); fillWave.closePath();
    ctx.fillStyle = gradient(ctx,surface,310,"#56b4aabf","#287e86d6","#174b60e0"); ctx.fill(fillWave);
    ctx.strokeStyle = "#b5f1d8"; ctx.lineWidth = 2.1; ctx.stroke(wave);
    ctx.clip(fillWave);
    for (let i=0;i<12;i++){
      const x=141+i*34+8*Math.sin(i+p*3);
      line(ctx, 'M'+x+' '+(surface+4+i%3*3)+'q7 1 13 -1', "#a2e3c179",1.3);
    }
    ctx.restore();
  }

  function drawPlank(ctx, amount, fixed) {
    if (amount <= 0) return;
    ctx.save(); ctx.translate(mix(289,278,amount),mix(260,250,amount)); ctx.rotate(mix(-.83,-.28,amount));
    path(ctx,"M-16 -4L14 -5 16 -2 14 4 -14 5Z","#c89a64","#62472f",1.4);
    line(ctx,"M-12 1Q-5 -2 9 -1 M-3 3L6 2","#94693f",.9);
    oval(ctx,-10,0,1.25,1.25,"#403b33");
    if (fixed) oval(ctx,10,-.3,1.3,1.3,"#403b33");
    ctx.restore();
  }

  function throwWater(ctx, amount, clearing) {
    if (amount <= 0 || clearing >= 1) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, amount * 3) * (1 - clearing);
    const stream = new Path2D();
    for (let i = 0; i <= 25; i++) {
      const t = mix(clearing, amount, i / 25);
      const x = 533 + 64 * t;
      const y = 176 - 54*t + 104*t*t;
      if (i===0) stream.moveTo(x,y); else stream.lineTo(x,y);
    }
    ctx.lineWidth = 3.7; ctx.strokeStyle = "#b0ecd6"; ctx.stroke(stream);
    for (let i=1; i<9; i++) {
      const t = mix(clearing, amount, i / 9);
      oval(ctx, 537+66*t, 176-51*t+99*t*t + Math.sin(i*42)*3,1.6,1.15,"#e1f3ce");
    }
    ctx.restore();
  }

  function surfaceFoam(ctx, p) {
    // The exterior sea is visible on each side of the open cutaway.
    for (let i = 0; i < 4; i++) {
      const d = 2 * Math.sin(p * 5 + i) + i * 2.4;
      const l = 91 - i * 12;
      const r = 552 + i * 12;
      line(ctx, `M${l-26} ${224+d}q10 -4 18 -2t14 -1 M${r} ${223+d}q9 -3 17 -1t11 -1`, i ? "#a5d4bd80" : "#c0e0c6b0", i === 0 ? 2 : 1);
    }
  }

  function animateWater(board, {variant, choice, step, progress = step}) {
    const {ctx, readings} = views.get(board);
    const p = choice === null ? 0 : progress;
    const lowStep = Math.min(3, Math.floor(p));
    const phase = p - lowStep;
    const from = holdState(variant, choice, lowStep);
    const to = holdState(variant, choice, Math.min(3,lowStep+1));
    const indexedBucket = choice === 0 ? 0 : 2;
    const startRepair = choice === 0 ? 1 : 0;
    const bailAge = p - indexedBucket;
    const repairAge = p - startRepair;
    const failed = variant === 1 && choice === 1;
    const floodTime = (100 - startingWater[variant]) / inflow;
    const sink = failed ? ease((p - floodTime) / (3 - floodTime)) : 0;
    // The scoop removes water from the bilge while the pirate still has to
    // climb up and throw the bucket outside. Water keeps entering an open hole.
    let water = failed ? Math.min(100, from.water + inflow * phase) : mix(from.water, to.water, phase);
    if (choice !== null && lowStep === indexedBucket && !from.sunk) {
      water = waterDuringBailing(from.water, from.hole === "Załatana" ? 0 : inflow, phase);
    }
    const level = waterName(water);
    if (readings[0].textContent !== level) readings[0].textContent = level;
    stamp(ctx,"sea",seascape);
    ctx.save(); ctx.translate(320,216 + 26*sink + Math.sin(p*5)*1.3);
    ctx.rotate(.004*Math.sin(p*4) - .035*sink);
    ctx.translate(-320,-216);
    stamp(ctx,"hull",hullPainting);
    const sealed = choice !== null && repairAge >= 2 && !failed;
    const isBailing = choice !== null && bailAge>=0 && bailAge<=1 && !(failed && p>=2);
    let x = 298, y = 285, direction = -1;
    let stride=0, crouch=.15, reach=.55, pouring=0;
    if (isBailing) {
      [x,y] = locationOnRoute(bucketTrip,bailAge);
      direction = 1;
      stride = bailAge>.2 && bailAge<.82 ? Math.sin(Math.PI*(bailAge-.2)/.62)*Math.sin(bailAge*44) : 0;
      crouch = clamp(1-Math.abs(bailAge-.1)*6);
      pouring = ease((bailAge-.8)/.17);
      reach = .26+.73*pouring;
    } else if (choice===0 && repairAge>=0 && repairAge<.62) {
      [x,y] = locationOnRoute(returnTrip,repairAge/.62);
      stride = Math.sin(repairAge/.62*Math.PI)*Math.sin(repairAge*48);
    } else if (choice!==null && !sealed) {
      crouch = .27;
      reach = .55+.38*Math.sin(repairAge*23);
    }
    const pose = {direction, stride: stride * 1.15, crouch, reach, tool: isBailing ? "bucket" : null, pouring};
    pirate(ctx, x, y, pose);
    leak(ctx,p,sealed);
    bilgeWater(ctx,water,p);
    // Keep the near-side pirate and breach legible through the cutaway water.
    // The part above the free surface keeps its dry colours.
    ctx.save();
    ctx.beginPath(); ctx.rect(100, 292 - water * .89 + 2, 452, 107); ctx.clip();
    ctx.globalAlpha = .52;
    pirate(ctx, x, y, pose);
    leak(ctx, p, sealed);
    ctx.restore();
    const approach = choice===0 ? .62 : .02;
    if (choice!==null && !from.sunk) drawPlank(ctx, ease((repairAge-approach)/.25),sealed);
    if (choice !== null && !failed) throwWater(ctx, ease((bailAge - .8) / .17), ease((bailAge - 1) / .16));
    ctx.restore();
    surfaceFoam(ctx, p);
    if (sink>0) {
      ctx.save(); ctx.globalAlpha = sink*.63;
      const surface=245 - 18*sink;
      path(ctx,'M0 '+surface+'Q80 '+(surface-7)+' 160 '+surface+'T320 '+surface+'T480 '+surface+'T640 '+surface+'V328H0Z',gradient(ctx,surface,height,"#609f9d","#255566"));
      ctx.restore();
    }
  }

  function waterPlate(board, scene) {
    const state = holdState(scene.variant, scene.choice, scene.step);
    plate(board,"woda",[["Poziom wody", waterName(state.water)],["Dziura w kadłubie",state.hole]]);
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
    animate: animateWater,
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

  function seaChart(ctx) {
    ctx.fillStyle = gradient(ctx,0,height,"#376668","#205657","#1c494a");
    ctx.fillRect(0,0,width,height);
    const wash=ctx.createRadialGradient(255,155,25,255,155,378);
    wash.addColorStop(0,"#58908748"); wash.addColorStop(1,"#122e3d40");
    ctx.fillStyle=wash; ctx.fillRect(0,0,width,height);
    for (let x=22; x<width; x+=42) line(ctx,'M'+x+' 0V328',"#b8d5be19",.8);
    for (let y=21; y<height; y+=42) line(ctx,'M0 '+y+'H640',"#b8d5be19",.8);
    for (let i=0; i<128; i++) {
      const x=(i*173+16)%633, y=(i*71+31)%323;
      line(ctx,'M'+x+' '+y+'q5 -2 9 -1t8 -1',i%3 ? "#91c0af24":"#123f4826",1);
    }
    // A small chart rose gives the tactical view a fixed orientation.
    ctx.save(); ctx.translate(42,40); ctx.strokeStyle="#c7c7a582"; ctx.lineWidth=.9;
    ctx.beginPath(); ctx.arc(0,0,13,0,Math.PI*2); ctx.stroke();
    line(ctx,"M0 -24V22 M-22 0H22 M-11 -11L11 11 M-11 11L11 -11","#c9d1b886",.9);
    path(ctx,"M0 -22L3 -4 0 0 -3 -4Z","#d2d3b6");
    path(ctx,"M0 17L-2 3 0 0 2 3Z","#9cbab0");
    ctx.restore();
    // Inset cartographer's marks sit outside the active course.
    for(let i=0;i<4;i++) {
      const x=i%2 ? 629:11, y=i<2 ? 10:318, sx=i%2?-1:1, sy=i<2?1:-1;
      line(ctx,'M'+(x+sx*11)+' '+y+'H'+x+'v'+(sy*11),"#c9d2b37a",1);
    }
  }

  function rock(ctx,x,y,scale,rotation) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(rotation); ctx.scale(scale,scale);
    const form="M-23 6L-16 -7 -4 -17 6 -19 20 -8 25 6 13 13 -4 15Z";
    oval(ctx,1,7,30,17,"#86afa169");
    path(ctx,"M-28 6 Q-25 -9 -6 -20 Q6 -26 22 -13 M28 5Q24 19 5 19 Q-11 20 -21 15",null,"#d1e8cfb0",1.3);
    path(ctx,form,"#8e9079","#526c66",1.2);
    path(ctx,"M-23 6L-16 -7 -4 -17 6 -19 0 -9 -5 -8 -9 3Z","#b6b39a");
    path(ctx,"M6 -19L20 -8 25 6 13 13 4 11 7 3 -2 -5Z","#666e62");
    path(ctx,"M-19 8L-11 1 -3 -5 7 3 3 12 -5 14Z","#91907b");
    line(ctx,"M-16 -6L-5 -14 0 -14 M-4 -5L-9 5 -19 8 M10 -14L13 -7 18 -5","#d4c7a77a",1.05);
    ctx.restore();
  }

  function shoal(ctx) {
    path(ctx,"M408 93 Q439 53 481 58 Q522 57 550 84 Q583 119 543 142 Q524 158 486 156 Q446 154 423 132 Q401 117 408 93Z","#97baa440");
    line(ctx,"M405 103Q405 79 447 62 Q490 42 526 64 M542 70Q569 78 568 112 Q566 136 544 147 M528 155Q491 170 454 155", "#9ec3ae47",1.1);
    rock(ctx,484,97,1.35,-.18);
    rock(ctx,514,119,.75,.32);
    rock(ctx,525,85,.52,.65);
    rock(ctx,454,119,.38,-.3);
  }

  function coursePosition(p,turn,collision) {
    // At impact the bow meets the near face of the rocks and travels no further.
    const forward=collision ? Math.min(p,1.86) : p;
    const x=111+169*forward;
    const bend=turn ? ease((forward-.22)/1.52) : 0;
    const y=114 - 66*bend;
    const slope=turn && forward>.22 && forward<1.74 ? -66*6*((forward-.22)/1.52)*(1-(forward-.22)/1.52)/(1.52*169) : 0;
    return {x,y,angle:Math.atan(slope)};
  }
  function wake(ctx,x,y,angle,length,p) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    const stern = -length*.37;
    const foam=ctx.createLinearGradient(stern-65,0,stern,0);
    foam.addColorStop(0,"#c6ebd600"); foam.addColorStop(.8,"#c6ebd657"); foam.addColorStop(1,"#e2edc8a9");
    for (const side of [-1,1]) {
      const ripple=2*Math.sin(p*15+side);
      path(ctx,'M'+(stern+3)+' '+(side*9)+'Q'+(stern-17)+' '+(side*12)+' '+(stern-65)+' '+(side*(20+ripple))+'Q'+(stern-25)+' '+(side*(20+ripple))+' '+stern+' '+(side*13)+'Z',foam);
    }
    ctx.restore();
  }

  function courseCrew(ctx,x,y,angle,length,p,choice) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    const factor=length/115;
    ctx.scale(factor,factor);
    const walk=ease((p-.12)/.65);
    const aft=[-29,-1], gun=[2,10], steps=[-11,-4];
    // Two distinct head coverings remain identifiable where the crew cross.
    [aft,gun].forEach((post,i) => {
      const leaving=choice!==null && (choice===2 || (i===0?choice===0:choice===1));
      const travel=leaving?walk:0;
      if (travel>=1) return;
      const x=mix(post[0],steps[0],travel);
      const y=mix(post[1],steps[1],travel);
      ctx.save(); ctx.globalAlpha=1-ease((travel-.8)/.2);
      oval(ctx,x+.7,y+1.25,4.4,3.8,"#283a36");
      oval(ctx,x,y,2.4,3.7,i ? "#f5d6a0" : "#c56c53");
      oval(ctx,x-.4,y-.6,2.1,2.15,i ? "#72553c":"#f1cc98");
      if (i===0) line(ctx,'M'+(x-2)+' '+(y-.2)+'l3 -1.2',"#ad5148",1.1);
      ctx.restore();
    });
    if (choice!==null && p>.75) {
      // Water is cast outside through the open aft section.
      const jets=choice===2 ? [1.01,1.18]:[1.13];
      jets.forEach((start,i) => {
        const t=clamp((p-start)/.46);
        if(t===0 || t===1) return;
        ctx.save(); ctx.globalAlpha=Math.sin(t*Math.PI);
        for(let drop=0;drop<6;drop++) {
          const u=clamp(t+(drop-3)*.06);
          oval(ctx,-31-9*u-i*5+Math.sin(drop)*1.5,-11-22*u+u*u*5,1.7-u*.6,2.3-u,palette.foam);
        }
        ctx.restore();
      });
    }
    ctx.restore();
  }

  function animateCrew(board,{variant,choice,step,progress=step}) {
    const {ctx,canvas}=views.get(board);
    const p=choice===null?0:progress;
    const reefs=variant===1;
    const turn=reefs && choice===1;
    const collision=reefs && choice!==1 && choice!==null;
    const own=coursePosition(p,turn,collision);
    const target={x:123+169*p,y:240+Math.sin(p*1.35)*5};
    stamp(ctx,"chart",seaChart);
    if(reefs) stamp(ctx,"shoal",shoal);
    ctx.save(); ctx.setLineDash([6,7]);
    line(ctx,"M55 114H600","#dfd7afaa",1.6);
    ctx.restore();
    const track=new Path2D(); track.moveTo(58,114);
    for (let n=0;n<=32;n++) {
      const point=coursePosition(p*n/32,turn,collision);
      track.lineTo(point.x,point.y);
    }
    ctx.lineWidth=2.1; ctx.strokeStyle="#8bd2be"; ctx.stroke(track);
    const manned=choice===null||choice===0||p<=.8;
    if(manned) {
      ctx.save(); ctx.translate(own.x,own.y); ctx.rotate(own.angle);
      if(choice!==null && choice!==0) ctx.globalAlpha=1-ease(p/.8);
      path(ctx,"M0 9L55 120Q15 138 -46 124Z","#b4ead51f");
      ctx.setLineDash([2.5,4]); line(ctx,"M0 12L55 120 M0 12L-46 124","#b5dec48c",1);
      ctx.restore();
    }
    wake(ctx,target.x,target.y,0,108,p+.17);
    wake(ctx,own.x,own.y,own.angle,114,p);
    window.atlasShips.drawSloop(ctx,{x:target.x,y:target.y,heading:Math.PI/2,length:108,enemy:true,sail:.73,time:p*2.7});
    window.atlasShips.drawSloop(ctx,{x:own.x,y:own.y,heading:own.angle+Math.PI/2,length:114,enemy:false,sail:.68,time:p*2.7});
    courseCrew(ctx,own.x,own.y,own.angle,114,p,choice);
    if(collision && p>1.82) {
      ctx.save();
      const f=clamp((p-1.82)/.18);
      ctx.globalAlpha=ease(f)*.9;
      for(let i=0;i<7;i++) {
        const a=-1.85+i*.51;
        const x=own.x+50, y=own.y+2;
        line(ctx,'M'+(x+8*Math.cos(a))+' '+(y+8*Math.sin(a))+'l'+(3+f*7)*Math.cos(a)+' '+(3+f*7)*Math.sin(a),i%2 ? "#f2cd88":"#c5eddb",1.8);
      }
      ctx.restore();
    }
    const emptyBy = choice===2 ? 1.35:1.55;
    const lifted = choice===null ? 0:ease((p-.72)/(emptyBy-.72));
    const intake = collision ? ease((p-1.83)/.17):0;
    const level = .68 - lifted * (choice === 2 ? .55 : .39) + intake * .47;
    canvas.parentElement.style.setProperty("--bilge", level);
  }

  function crewPlate(board,scene) {
    const state=crewState(scene.variant===1,scene.choice,scene.step);
    const view=plate(board,"zaloga",[["Kurs slupa",state.course],["Pod pokładem",state.hold],["Na burcie",state.gun]]);
    view.canvas.parentElement.classList.add("crew-watch");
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
    animate: animateCrew,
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
