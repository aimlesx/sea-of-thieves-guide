(() => {
  "use strict";

  const lessons = window.atlasLessons ||= {};
  const charts = new WeakMap();
  const turn = Math.PI * 2;
  const foam = "#d9f6e8";
  const mint = "#9cefd6";
  const coral = "#ffae91";
  const gold = "#ffe09c";
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = t => t * t * (3 - 2 * t);

  function line(ctx, points, color, width = 1, dash = []) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function polygon(ctx, points, color) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, turn);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ring(ctx, x, y, rx, ry, color, width) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, turn);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function label(ctx, text, [x, y], color = "#f4eedb", align = "center") {
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = "#163d40";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // Seed the scenery once per size so the ripples stay anchored while a chart is scrubbed.
  function randomWater() {
    let n = 18439;
    return () => {
      n = (1664525 * n + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }

  function sea(ctx, view, bay) {
    const {w, h} = view;
    const random = randomWater();
    const depth = ctx.createLinearGradient(0, 0, w * .92, h * .33);
    depth.addColorStop(0, bay ? "#6ab9a0" : "#1c716f");
    depth.addColorStop(.28, bay ? "#318e84" : "#1a696b");
    depth.addColorStop(.62, "#145865");
    depth.addColorStop(1, "#113f51");
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, w, h);
    // Long broken facets under the crests suggest the directional sea swell from above.
    for (let i = 0; i < w * h / 660; i++) {
      const x = random() * (w + 35) - 25, y = random() * h;
      const length = 8 + random() * 45, rise = length * (.025 + random() * .095);
      polygon(ctx, [[x, y], [x + length * .35, y - rise], [x + length, y - rise * .75],
        [x + length * .42, y + rise]], i % 4 ? "#b3f2d609" : "#052c400c");
    }
    const flecks = [];
    for (let i = 0; i < w * h / 3900; i++) {
      flecks.push([random() * w, random() * h, 5 + random() * 12, random() * turn]);
    }
    return flecks;
  }

  function swell(ctx, flecks, time, bay, view) {
    for (const [x, y, span, offset] of flecks) {
      // The coast belongs to the cached illustration and must remain dry.
      if (bay && (x < view.w * .31 || (x < view.w * .52 && y < view.h * .32))) continue;
      const phase = offset + time * 2.2;
      const shimmer = (Math.sin(phase) + 1) / 2;
      const dx = Math.sin(phase * .5) * 2;
      const dy = Math.cos(phase) * 1.8;
      line(ctx, [[x + dx, y + dy], [x + dx + span * .4, y + dy - 1.4],
        [x + dx + span, y + dy - 1]], "rgba(214,246,225," + (.04 + shimmer * .21) + ")", .9);
    }
  }

  function palm(ctx, x, y, radius, twist) {
    ctx.save();
    ctx.translate(x, y);
    const lean = radius * .23;
    ellipse(ctx, lean, radius*.36, radius*.72, radius*.43, "#243f3d37");
    line(ctx, [[lean * 1.8,radius*.48],[lean*.69,radius*.22],[0,0]],"#735d40",2.4);
    ctx.rotate(twist);
    for (let i=0;i<8;i++) {
      ctx.rotate(.7854);
      const reach=radius*(.75+.22*Math.sin(i*2.7+twist));
      const bend=reach*(.15+.12*Math.sin(i*1.6));
      const frond= [[0,0],[-.12*reach,-.2*reach],[-.2*reach,-.48*reach],
        [-.13*reach,-.53*reach],[-.12*reach,-.67*reach],
        [bend*.2,-.85*reach],[bend,-reach],[bend*.6,-.75*reach],
        [.1*reach,-.62*reach],[.12*reach,-.57*reach],[.07*reach,-.42*reach],
        [.1*reach,-.4*reach],[.06*reach,-.23*reach]];
      polygon(ctx,frond,i%2 ? "#729462" : "#508464");
      polygon(ctx,[[0,0],[-.1*reach,-.29*reach],[-.065*reach,-.6*reach],[bend,-reach],
        [bend*.24,-.7*reach],[.05*reach,-.38*reach]],"#386e55");
    }
    ellipse(ctx,0,0,1.9,1.6,"#b6ad71");
    ctx.restore();
  }

  function crag(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ellipse(ctx, .17, .36, 1.22, .97, "#153e4480");
    const outline = [[-.98,.32],[-.81,-.32],[-.28,-.85],[.24,-1],[.67,-.55],[1,-.04],[.77,.6],[-.12,.91],[-.65,.71]];
    polygon(ctx, outline, "#93a09a");
    polygon(ctx, [outline[0],outline[1],outline[2],[-.08,-.2],[-.33,.24]], "#adbaaa");
    polygon(ctx, [outline[2],outline[3],outline[4],[.23,-.1],[-.08,-.2]], "#c7c6a9");
    polygon(ctx, [outline[4],outline[5],outline[6],[.26,.24],[.23,-.1]], "#6d8382");
    polygon(ctx, [outline[0],[-.33,.24],[-.08,-.2],[.26,.24],outline[7],outline[8]], "#8c9990");
    polygon(ctx, [[.26,.24],outline[6],outline[7]], "#566b6a");
    ctx.restore();
  }

  function drawBay(ctx, view) {
    const {w, h, at, u} = view;
    // A continuous strand of sand, shallow water over the reef, and the deeper channel.
    const edge = [[0,-5],[22,-5],[24,3],[23,7],[20,12],[19,16],[21,20],[25,24],
      [25,29],[23,34],[18,37],[16,42],[15,48],[17,53],[16,59],[13,63],[10,67],
      [8,73],[10,78],[13,81],[13,86],[10,92],[12,97],[11,105],[0,105]];
    const strand = edge.map(p => at(...p));
    const strandPath = offset => {
      const points = strand.map(([x,y],i) => [x + offset * u * (1 + .21 * Math.sin(i*1.7)), y]);
      const path = new Path2D();
      path.moveTo(...points[0]);
      for (let i=1;i<points.length-1;i++) {
        const [x,y]=points[i], [nx,ny]=points[i+1];
        path.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
      }
      path.lineTo(...points.at(-1)); path.closePath();
      return path;
    };
    for (const [offset,color] of [[37,"#8ac8ac24"],[25,"#92cbb030"],[15,"#a3d8b53e"],
      [8,"#bfdfb56b"],[3,"#dbebc7"],[0,"#dfc792"],[-5,"#dbbb82"],[-13,"#b99f67"],
      [-16,"#97a16a"],[-22,"#6e905f"],[-32,"#4e7959"]]) {
      ctx.fillStyle=color;ctx.fill(strandPath(offset));
    }
    const random=randomWater();
    ctx.save();ctx.clip(strandPath(0));
    // Pebbles, bobbing grasses and patches of undergrowth break up the shore on wider charts.
    for(let i=0;i<w*h/170;i++) {
      const x=random()*w*.26,y=random()*h, r=(.35+random()*1.25)*u;
      ellipse(ctx,x,y,r*1.5,r*.6,i%2 ? "#e5d1995c" : "#425f5144");
    }
    ctx.save();ctx.clip(strandPath(-19));
    for(let i=0;i<w*h/1200;i++) {
      const x=random()*w*.24, y=random()*h, r=(1.7+random()*4)*u;
      polygon(ctx,[[x-r,y+r*.5],[x-r*.45,y-r*.57],[x+r*.1,y-r*.24],[x+r*.6,y-r],[x+r,y+r*.51]],
        i%2 ? "#8caa7066" : "#3e695873");
    }
    ctx.restore();
    [[10,14,7],[7,15,4],[12,32,8],[15,32,4],[4,60,6],[9,84,7]].forEach(([x,y,r])=>{
      crag(ctx,...at(x,y),r*u,r*.7*u);
    });
    ctx.restore();
    [[4,10,19],[12,8,18],[7,19,17],[12,21,14],[16,26,15],[5,30,19],[6,44,16],
      [4,55,18],[9,57,14],[2,73,17],[5,82,18],[2,91,16]].forEach(([x,y,r], i) => {
        const [px,py] = at(x,y);
        palm(ctx, px, py, r * u, i * .61);
      });
    const [dockX, dockY] = at(12,56), end = w * .403, depth = 11 * u;
    ctx.save();
    ctx.translate(dockX, dockY);
    const length = end - dockX;
    ctx.fillStyle = "#16474588";
    ctx.fillRect(3*u, 2*u, length, depth+4*u);
    ctx.fillStyle = "#684d36";
    ctx.fillRect(0, -depth/2, length, depth);
    for (let x = 0, i = 0; x < length; x += 4.2*u, i++) {
      ctx.fillStyle = ["#b78d59","#ac8152","#c59b67","#a17e55"][i % 4];
      ctx.fillRect(x, -depth/2 + Math.sin(i*12)*.5*u, Math.min(length-x,3.8*u), depth - .8*u);
    }
    for (let x = 3*u; x < length; x += 18*u) {
      for (const side of [-1, 1]) {
        ellipse(ctx, x, side*depth/2, 1.9*u, 2*u, "#584a35");
        ellipse(ctx, x-.3*u, side*depth/2-.6*u, 1.4*u, 1.25*u, "#d0aa72");
      }
    }
    // A coil of rope, lashings and a lantern identify the timber jetty at close range.
    for(let i=0;i<3;i++) ring(ctx,length-8*u,-depth*.55+3*u,(3.4-i*.7)*u,(2.3-i*.5)*u,"#dbc594",.6*u);
    line(ctx,[[length-8*u,-depth*.5+3*u],[length-5*u,depth*.25],[length-2*u,depth*.45]],"#d8ba87",.8*u);
    ctx.fillStyle="#674b36";
    ctx.fillRect(length-18*u,-depth/2-5*u,1.8*u,5.5*u);
    ctx.fillStyle="#3c4842";
    ctx.fillRect(length-19.2*u,-depth/2-6.8*u,4.1*u,3.8*u);
    ctx.fillStyle="#f1ca7e";
    ctx.fillRect(length-18.2*u,-depth/2-5.8*u,2*u,2*u);
    ctx.restore();

    const [rockX, rockY] = at(42,22);
    ellipse(ctx, rockX+4*u, rockY+2*u, 33*u, 20*u, "#91c0a55c");
    ring(ctx, rockX+4*u, rockY+2*u, 32*u, 19.5*u, "#e5ebc889", 1.1*u);
    crag(ctx, rockX-8*u, rockY, 20*u, 15*u);
    crag(ctx, rockX+14*u, rockY+5*u, 13*u, 11*u);
    crag(ctx, rockX+21*u, rockY-8*u, 5*u, 4.5*u);
    label(ctx,"Skały", [rockX, rockY - 23*u]);
    label(ctx,"Pomost", at(23,64));
    label(ctx,"Wyjście z zatoki", [w - 12, h * .64], gold, "right");
    line(ctx, [[w-40,h*.68],[w-13,h*.68],[w-19,h*.68-3.5]],gold,1.3);
  }

  function compass(ctx, view) {
    const x = view.w - 24, y = 33;
    ctx.save();
    ctx.translate(x,y);
    ctx.strokeStyle = "#ccddc188";
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.arc(0,0,9,0,turn);
    ctx.stroke();
    for (let n=0; n<4; n++) {
      const tip = n % 2 ? 11 : 14;
      polygon(ctx, [[0,-tip],[2.5,0],[0,0]],"#d5dec5ba");
      polygon(ctx, [[0,-tip],[-2.5,0],[0,0]],"#b6c8b350");
      ctx.rotate(Math.PI/2);
    }
    ctx.fillStyle="#eae7cc"; ctx.textAlign="center"; ctx.font="11px Georgia, serif";
    ctx.fillText("N",0,-17);
    ctx.restore();
  }

  function mount(board, state, bay, draw, legend) {
    let chart = charts.get(board);
    if (!chart) {
      const wrap = document.createElement("div"), canvas = document.createElement("canvas");
      wrap.className = "sailing-plot";
      const key = document.createElement("div");
      key.className = "sailing-plot-key";
      for (const [kind, name] of legend) {
        const item = document.createElement("span"), mark = document.createElement("i");
        mark.className = "plot-" + kind;
        item.append(mark, name); key.append(item);
      }
      wrap.append(canvas,key);
      board.replaceChildren(wrap);
      const ctx = canvas.getContext("2d");
      const underlay = document.createElement("canvas");
      chart = {state, draw, ctx, underlay, view:null};
      function resize() {
        const {width:w, height:h} = canvas.getBoundingClientRect();
        if (!w || !h) return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
        if (chart.view && pw === canvas.width && ph === canvas.height) return;
        canvas.width = underlay.width = pw;
        canvas.height = underlay.height = ph;
        const back = underlay.getContext("2d");
        back.setTransform(pw/w, 0, 0, ph/h, 0, 0);
        back.lineJoin = back.lineCap = "round";
        ctx.setTransform(pw/w, 0, 0, ph/h, 0, 0);
        ctx.lineJoin = ctx.lineCap = "round";
        const u = Math.min(1.32, Math.max(.69, Math.min(w/440, h/310)));
        const view = {w,h,u, at:(x,y)=>[x*w/100,y*h/100]};
        chart.flecks = sea(back, view, bay);
        if (bay) drawBay(back,view);
        compass(back,view);
        chart.view = view;
        repaint(chart);
      }
      charts.set(board,chart);
      new ResizeObserver(resize).observe(canvas);
      resize();
    }
    chart.state = state;
  }

  function repaint({ctx,underlay,view,flecks,state,draw}) {
    if (!view) return;
    ctx.drawImage(underlay,0,0,view.w,view.h);
    const t = state.choice === null ? 0 : (state.progress ?? state.step);
    swell(ctx,flecks,t,draw === drawBerth,view);
    draw(ctx,view,state,t);
  }

  function animate(board,state) {
    const chart = charts.get(board);
    if (!chart) return;
    chart.state = state;
    repaint(chart);
  }

  function wake(ctx, x, y, heading, length, strength, time) {
    if (strength < .02) return;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(heading); ctx.scale(length/60,length/60);
    ctx.globalAlpha = strength;
    const reach = 20 + 21*strength;
    for (const side of [-1,1]) {
      ctx.beginPath();
      ctx.moveTo(side*2,-19);
      ctx.quadraticCurveTo(side*12,-6,side*12.7,15);
      ctx.quadraticCurveTo(side*14,28,side*21,reach);
      ctx.lineWidth=1.3; ctx.strokeStyle="#c7f5e489"; ctx.stroke();
      for (let j=0; j<5; j++) {
        const phase = (time*.78 + j*.2) % 1;
        const dy = 15 + phase*reach;
        const dx = side * (6 + phase*10 + Math.sin(j*3+phase*6)*1.3);
        line(ctx,[[dx,dy],[dx+side*2.7,dy+4.5]],"rgba(221,249,232," + (.52*(1-phase)) + ")",1.4);
      }
    }
    ctx.restore();
  }

  function bezier(points,t) {
    const k=1-t, [a,b,c,d]=points;
    return a.map((v,i)=> v*k*k*k + 3*b[i]*k*k*t + 3*c[i]*k*t*t + d[i]*t*t*t);
  }

  function course(points,t) {
    const a=bezier(points,Math.max(0,t-.004)), b=bezier(points,Math.min(1,t+.004));
    return Math.atan2(b[0]-a[0],a[1]-b[1]);
  }

  function trace(ctx,points,t,color,width,dash=[]) {
    if (!t) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i=1;i<=30;i++) ctx.lineTo(...bezier(points,t*i/30));
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  }

  function berthRoute(view, variant, choice, length) {
    const {at,u}=view;
    const start=at(42,variant ? 46 : 87);
    const [x,y]=start, rock=at(42,22);
    const contact=rock[1]+13*u+length*.43;
    if (choice === 0 && !variant) {
      return [start, at(42,64), at(43,51), at(49.5,51)];
    }
    if (choice === 0) {
      return [start, [x,mix(y,contact,.55)], [x+2*u,contact+4*u], [x+7*u,contact-1*u]];
    }
    const endY = choice === 2 ? (variant ? y-9*u : y-23*u) : contact+(variant ? 0 : 7*u);
    return [start,[x,mix(y,endY,.33)],[x,mix(y,endY,.66)],[x,endY]];
  }

  function anchorSymbol(ctx,x,y,u) {
    ctx.save(); ctx.translate(x,y); ctx.scale(u,u);
    ellipse(ctx,0,0,9,9,"#173e43");
    ring(ctx,0,0,9,9,gold,1);
    ring(ctx,0,-4,1.35,1.35,gold,1);
    line(ctx,[[0,-2.5],[0,5]],gold,1.3);
    line(ctx,[[-4.8,1.3],[-3.4,4],[0,5],[3.4,4],[4.8,1.3]],gold,1.3);
    ctx.restore();
  }

  function drawBerth(ctx,view,{variant,choice},t) {
    const {at,u,w}=view;
    const length=Math.max(42,53*u);
    const route=berthRoute(view,variant,choice,length);
    const [endX,endY]=route[3];
    const canDepart=choice===0 && variant===0;
    const collision=choice!==null && choice!==2 && variant===1;
    // The full sail carries momentum. With the anchor dropped the hull stops much earlier.
    const brakeAt=choice===2 ? .46 : .98;
    const run=between(t,0,brakeAt);
    const arrival=choice===2 ? 1-(1-run)**2 : choice===0 ? 1-(1-run)**1.65 : run*(1.55-.55*run);
    const final=canDepart ? at(84,51) : at(82,Math.max(46,endY/view.h*100));
    const departure=[[endX,endY],[endX+(final[0]-endX)*.27,endY],
      [final[0]-(final[0]-endX)*.24,final[1]],final];
    const leave=canDepart ? between(t,1.17,2)**1.85 : 0;
    const pos=leave ? bezier(departure,leave) : bezier(route,arrival);
    let heading=leave ? course(departure,leave) : course(route,arrival);
    if (collision) heading+=Math.sin(between(t,.9,1.22)*turn)*.038*(1-between(t,.9,1.22));

    if (t>0) trace(ctx,route,arrival,mint,1.8);
    if (t>=1) {
      trace(ctx,departure,smooth(between(t,.96,1.55)),gold,1.65,[2,5]);
      if (canDepart) {
        ring(ctx,endX,endY,3.8*u,3.8*u,gold,1.1);
        trace(ctx,departure,leave,mint,1.9);
      }
    }
    const initialWake=choice===null ? .75 : 1-smooth(run);
    const speed=Math.max(initialWake,leave ? .32+.62*leave : 0);
    wake(ctx,...pos,heading,length,speed,t);
    const sailRaise=choice===0 ? between(t,.03,.69) : choice===1 ? between(t,.56,1.02) : 0;
    const sail=choice===null ? 1 : Math.max(1-smooth(sailRaise),canDepart ? smooth(between(t,1.1,1.65)) : 0);
    window.atlasShips.drawSloop(ctx,{x:pos[0],y:pos[1],heading,length,sail,time:t*2});

    if (collision && t>.89) {
      const touch=between(t,.89,1.27);
      const x=pos[0]+Math.sin(heading)*length*.41, y=pos[1]-Math.cos(heading)*length*.41;
      if (touch<1) {
        ctx.save(); ctx.globalAlpha=1-touch;
        for (let n=0;n<6;n++) {
          const a=-2.95+n*.55;
          line(ctx, [[x+Math.cos(a)*(2+6*touch)*u,y+Math.sin(a)*(2+6*touch)*u],
            [x+Math.cos(a)*(6+10*touch)*u,y+Math.sin(a)*(6+10*touch)*u]],"#ffe3a2",1.5);
        }
        ctx.restore();
      }
      if (t>=1) label(ctx,choice===0 ? "Otarcie o skały" : "Uderzenie w skały", [w-11,view.h*.29],coral,"right");
    }
    if (choice===2 && t>=brakeAt) {
      const symbolX=pos[0]+length*.33;
      anchorSymbol(ctx,symbolX,pos[1]+length*.23,Math.min(1.15,u));
      if (t>=1) label(ctx,"Kotwica w dole",[w-11,view.h*.29],gold,"right");
    }
  }

  function numberedMark(ctx, x, y, number, hit, size) {
    ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
    const color=hit ? gold : foam;
    if (hit) {
      ctx.beginPath();
      for (let i=0;i<16;i++) {
        const a=i*Math.PI/8, r=i%2 ? 4.1 : 8.6;
        if (!i) ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
        else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      ctx.closePath(); ctx.strokeStyle=color; ctx.lineWidth=1.5; ctx.stroke();
    } else {
      ring(ctx,0,0,8.5,3.7,"#123e48",2.5);
      ring(ctx,0,0,8.5,3.7,color,1.3);
      line(ctx,[[-3.5,-2.7],[-5.7,-6.8]],color,1.4);
      line(ctx,[[.5,-3.3],[1,-9]],color,1.4);
      line(ctx,[[3,-3],[6,-6]],color,1.4);
    }
    const badgeX=(number===1 ? -1 : 1)*14;
    line(ctx,[[0,2],[badgeX,11]],color,.85);
    ellipse(ctx,badgeX,11,8.3,8.3,"#123c43");
    ring(ctx,badgeX,11,8.3,8.3,color,1.2);
    ctx.font="bold 11px system-ui, sans-serif"; ctx.fillStyle="#fff6e2"; ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(number,badgeX,11);
    ctx.restore();
  }

  function spray(ctx,x,y,t,u,hit) {
    ctx.save(); ctx.translate(x,y); ctx.scale(u,u);
    ctx.globalAlpha=1-t;
    if (!hit) {
      ring(ctx,0,2,6+20*t,2+8*t,foam,1.4);
      ring(ctx,0,2,3+12*t,1+5*t,"#b8e4de",1);
    }
    for (let i=0;i<10;i++) {
      const a=i*2.39, distance=(7+i%4*3)*t;
      const dx=Math.cos(a)*distance;
      const dy=Math.sin(a)*distance*.55-(hit?6:15)*Math.sin(t*Math.PI)*(1+(i%3)*.14);
      line(ctx,[[dx*.8,dy*.75],[dx,dy]],hit ? (i%2 ? "#f8c56d" : "#df9d67") : foam,1.4);
    }
    ctx.restore();
  }

  function muzzle(ctx,from,t,u) {
    if (t<=0 || t>=1) return;
    ctx.save(); ctx.translate(...from); ctx.scale(u,u);
    if (t<.42) {
      ctx.globalAlpha=1-t/.42;
      polygon(ctx,[[0,-2],[7,-5],[6,-2],[19,0],[7,2],[9,4],[0,2]],"#ffe8a5");
    }
    ctx.globalAlpha=(1-t)*.65;
    for (let i=0;i<4;i++) {
      ellipse(ctx,3+i*2+t*(9+i*2),Math.sin(i*2.3)*3-t*i,2+t*(3+i),1.7+t*(3+i),
        i%2 ? "#dbe5d2" : "#b6c8ba");
    }
    ctx.restore();
  }

  function drawExchange(ctx,view,{variant,choice},t) {
    const {at,u,h}=view, length=65*u;
    const shotAt=.49, impactAt=1.68;
    // Freeze the comparison at impact. Both decks, the hole/splash and their tracks share the same instant.
    const sailing=between(t,0,impactAt);
    const own=at(22,65-24*sailing), enemy=at(72,59-24*sailing);
    const first=variant ? [at(72,0)[0],at(0,59)[1]+length*.57+10*u] : at(54,59);
    const launch=at(22,65-24*(shotAt/impactAt));
    launch[0]+=length*.18; launch[1]-=length*.065;
    const impact=at(72,35);
    const behind=length*.58+8*u;
    const second=variant
      ? [at(choice===0 ? 87 : 72,35)[0],impact[1]+(choice===1 ? 0 : behind)]
      : at(choice===0 ? 72 : 54, choice===1 ? 19 : 35);
    const hit=choice!==null && choice===variant;
    const travel=between(t,shotAt,impactAt);
    const scale=Math.min(1.15,Math.max(.92,u));
    line(ctx,[at(22,85),own],mint,1.5);
    line(ctx,[at(72,88),enemy],coral,1.65,[4,4]);
    const firstOrigin=at(22,65);
    firstOrigin[0]+=length*.18; firstOrigin[1]-=length*.065;
    line(ctx,[firstOrigin,first],"#d6ecdf88",1.25,[2,5]);
    if (travel>0) {
      const under=[mix(launch[0],second[0],travel),mix(launch[1],second[1],travel)];
      line(ctx,[launch,under],"#f9d99dba",1.3,[2,4.5]);
    }
    for (const [pos,foe] of [[own,false],[enemy,true]]) {
      wake(ctx,...pos,0,length,.75,t);
      window.atlasShips.drawSloop(ctx,{x:pos[0],y:pos[1],heading:0,length,enemy:foe,sail:.82,time:t*1.6});
    }
    if (t>shotAt && t<impactAt) {
      const position=k=>{
        const arc=4*k*(1-k)*(choice===0 ? 24 : 14)*u;
        return [mix(launch[0],second[0],k),mix(launch[1],second[1],k)-arc];
      };
      const [x,y]=position(travel);
      const shadowY=mix(launch[1],second[1],travel);
      ellipse(ctx,x+1.6*u,shadowY+1.7*u,3.1*u,1.5*u,"#092e43a6");
      line(ctx,[position(Math.max(0,travel-.12)),[x,y]],"#fae9c78c",1.25*u);
      ellipse(ctx,x,y,3.3*u,3.3*u,"#f2d18a");
      ellipse(ctx,x,y,2.25*u,2.25*u,"#283e40");
      ellipse(ctx,x-.7*u,y-.9*u,.65*u,.65*u,"#d4cda9");
    }
    if (choice!==null) muzzle(ctx,launch,between(t,shotAt,shotAt+.37),u);
    if (t<.42) spray(ctx,...first,.35+.65*t/.42,u,false);
    numberedMark(ctx,...first,1,false,scale);
    if (t>=impactAt && choice!==null) {
      spray(ctx,...second,between(t,impactAt,2),u,hit);
      numberedMark(ctx,...second,2,hit,scale);
    }
    label(ctx,"Twój slup",[own[0],h*.925],mint);
    label(ctx,"Rywal",[enemy[0],h*.925],coral);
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
      mount(board, state, true, drawBerth, [["own", "Tor slupa"], ["exit", "Plan odejścia"]]);
    },
    animate,
    caption(variant, choice, step) {
      if (choice === null || step === 0) return variant
        ? "Dziób wskazuje skały tuż przed pomostem. Wolna woda jest po prawej."
        : "Slup zbliża się do pomostu. Skały leżą na przedłużeniu kursu, a wyjście jest po prawej.";
      if (step === 2 && !variant && choice === 0) return "Slup ruszył od pomostu po opuszczeniu żagla. Okrąg na zakręcie toru oznacza miejsce postoju.";
      if (step === 2) return berthStops[variant][choice] + " Kropki pokazują plan odejścia po przygotowaniu slupa.";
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
    ["Slup od razu ruszył po opuszczeniu żagla. Wczesny skręt ustawił dziób na wyjście, a kotwica pozostała w górze.",
     "Pomost został za rufą. Przed opuszczeniem żagla obróć slup ku wolnej wodzie, żeby ominąć skały.",
     "Slup stoi bezpiecznie, lecz daleko od pomostu. Przed odejściem podnieś żagiel, wybierz kotwicę i ustaw dziób na wyjście."],
    ["Zabrakło miejsca na wyhamowanie żaglem. Sprawdź kadłub po otarciu i wykręć dziób ku wyjściu.",
     "Późne hamowanie kończy się uderzeniem. Sprawdź przeciek i ustaw dziób na wolną wodę przed ponownym rozpędzeniem.",
     "Kotwica ocaliła kadłub w ciasnym podejściu. Przy podniesionym żaglu wybierz kotwicę, potem obróć dziób i odpłyń."]
  ];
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
      mount(board, state, false, drawExchange, [["own", "Twój slup"], ["foe", "Rywal"]]);
    },
    animate,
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

  lessons.postoj = berth;
  lessons.strzal = shot;
})();
