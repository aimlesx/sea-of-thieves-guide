(() => {
  "use strict";

  const lessons = window.atlasLessons ||= {};
  const stock = [
    { name: "Jedzenie", item: "Owoc", count: 8 },
    { name: "Deski", item: "Deska", count: 6 },
    { name: "Kule", item: "Kula", count: 10 }
  ];

  function drawing(canvas, width, height) {
    // All coordinates describe the chart on paper, independently of screen size.
    const density = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = width * density;
    canvas.height = height * density;
    const ctx = canvas.getContext("2d");
    ctx.scale(density, density);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    return ctx;
  }

  function inkShape(ctx, trace, fill, outline, weight = 1.5) {
    ctx.beginPath();
    trace(ctx);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (outline) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function ellipse(ctx, x, y, rx, ry, fill, outline, weight) {
    inkShape(ctx, p => p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), fill, outline, weight);
  }

  function paintBarrel(canvas, index) {
    const ctx = drawing(canvas, 100, 92);
    const line = "#313529";
    ellipse(ctx, 50, 81, 31, 4, "#0b332f");
    inkShape(ctx, p => {
      p.moveTo(27, 21); p.quadraticCurveTo(16, 48, 25, 74);
      p.bezierCurveTo(30, 86, 70, 86, 75, 74);
      p.quadraticCurveTo(84, 48, 73, 21); p.closePath();
    }, "#c99a5c", line, 2);
    for (const x of [30, 39, 50, 61, 70]) {
      const curve = (x - 50) * .28;
      inkShape(ctx, p => {
        p.moveTo(x, 26); p.quadraticCurveTo(x + curve, 56, x, 78);
      }, null, "#8c5c37", 1.1);
    }
    [[24, 76, 33], [23, 77, 65]].forEach(([left, right, y]) => {
      inkShape(ctx, p => {
        p.moveTo(left, y); p.quadraticCurveTo(50, y + 9, right, y);
        p.lineTo(right, y + 5); p.quadraticCurveTo(50, y + 14, left, y + 5); p.closePath();
      }, "#57716a", line, 1.1);
    });
    ellipse(ctx, 50, 22, 23, 7, "#b98648", line, 2);
    ellipse(ctx, 50, 22, 18.5, 4, null, "#6f5131", .9);
    ellipse(ctx, 50, 52, 15, 14, "#f5e5bb", "#88623f", 1);
    if (index === 0) {
      ellipse(ctx, 50, 53, 7.4, 7.1, "#a54732", line, 1.1);
      contour(ctx, [[47,47],[46,42],[49,44],[51,41],[52,44],[55,42],[53,47]], "#9a5134", line);
      inkShape(ctx, p => { p.moveTo(45, 52); p.quadraticCurveTo(45, 50, 47, 49); }, null, "#ead0a4", .9);
    } else if (index === 1) {
      ctx.translate(50, 52); ctx.rotate(-.53);
      ctx.fillStyle = "#b27a3c"; ctx.fillRect(-10, -2, 20, 7);
      ctx.strokeStyle = line; ctx.lineWidth = 1.2; ctx.strokeRect(-10, -2, 20, 7);
      inkShape(ctx, p => { p.moveTo(-5, 1); p.lineTo(7, 1); }, null, line, .8);
    } else {
      for (const [x, y] of [[45, 55], [55, 55], [50, 47]]) {
        ellipse(ctx, x, y, 4.7, 4.7, "#435956", line, 1);
        ellipse(ctx, x - 1.4, y - 1.5, 1.2, 1.1, "#d5d9bb");
      }
    }
  }

  const stockFeedback = [
    [
      "Owoc przywraca zdrowie. Przy przecieku zabraknie ci deski, więc czeka cię drugi kurs do beczek, a woda wciąż napływa.",
      "W kieszeni masz deskę. Możesz od razu przyłożyć ją do dziury i rozpocząć naprawę.",
      "Kula przyda się przy dziale. Przy dziurze w kadłubie trzeba będzie zawrócić po deskę."
    ],
    [
      "Owoc pomoże po utracie zdrowia. Przy pustym dziale musisz jednak wrócić po kulę, a rywal w tym czasie płynie dalej.",
      "Deska umożliwi naprawę kadłuba. Przy pustym dziale czeka cię jeszcze jeden kurs do beczki z kulami.",
      "Kula jest pod ręką. Możesz od razu załadować puste działo, póki rywal jest przy burcie."
    ]
  ];

  lessons.zapasy = {
    question: "Do której beczki podejdziesz przed zmianą stanowiska?",
    choices: ["Weź owoc", "Weź deskę", "Weź kulę"],
    variants: [
      { label: "Naprawa kadłuba", situation: "Masz pełne zdrowie i puste kieszenie. Woda jest nisko, w kadłubie została jedna dziura. Po drodze do niej zdążysz sięgnąć do jednej beczki." },
      { label: "Zmiana przy dziale", situation: "Masz pełne zdrowie i puste kieszenie. Przejmujesz nienaładowane działo, a rywal jest przy burcie. Po drodze zdążysz sięgnąć do jednej beczki." }
    ],
    render(board, { variant, choice }) {
      const shelves = stock.map((supply, i) => {
        const picked = i === choice;
        return '<div class="port-supply' + (picked ? ' port-picked' : '') + '"><canvas></canvas><strong>' +
          supply.name + '</strong><span>× ' + (supply.count - Number(picked)) + '</span></div>';
      }).join("");
      const item = choice === null ? "Pusto" : stock[choice].item + " × 1";
      board.innerHTML = '<div class="port-store"><p class="port-board-title">Beczki na statku</p><div class="port-shelves">' +
        shelves + '</div><div class="port-inventory"><p><span>W kieszeni</span><strong>' + item +
        '</strong></p><p><span>Twoje stanowisko</span><strong>' + (variant === 0 ? "Przy przecieku" : "Przy dziale") + '</strong></p></div></div>';
      board.querySelectorAll("canvas").forEach(paintBarrel);
    },
    caption(variant, choice) {
      if (choice === null) return "W beczkach jest 8 owoców, 6 desek i 10 kul. Kieszenie są puste.";
      return "W kieszeni masz jeden przedmiot. " + stock[choice].item + " pochodzi z beczki, w której zostało " + (stock[choice].count - 1) + " szt.";
    },
    result(variant, choice) { return stockFeedback[variant][choice]; }
  };

  function contour(ctx, points, fill, outline) {
    inkShape(ctx, p => {
      p.moveTo(...points[0]);
      for (const [x, y] of points.slice(1)) p.lineTo(x, y);
      p.closePath();
    }, fill, outline, 1);
  }

  function drawSea(canvas, ownVisible) {
    // The same land and positions on both tables let the player compare the marks.
    const ctx = drawing(canvas, 240, 145);
    const width = 240, height = 145;
    ctx.fillStyle = "#d3d9b8"; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#9cae92"; ctx.lineWidth = .55;
    ctx.beginPath();
    for (let x = 14; x < width; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
    for (let y = 10; y < height; y += 24) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
    ctx.stroke();
    const coast = [
      [[0, 5], [22, 8], [28, 17], [42, 19], [49, 28], [41, 36], [44, 43], [27, 53], [22, 64], [0, 69]],
      [[123, 101], [134, 94], [143, 97], [148, 105], [155, 110], [147, 117], [133, 119], [129, 112], [120, 110]],
      [[193, 145], [204, 129], [202, 119], [218, 112], [219, 101], [240, 99], [240, 145]]
    ];
    for (const island of coast) {
      contour(ctx, island, "#d0b77f", "#758870");
      const [cx, cy] = island.reduce(([x, y], pt) => [x + pt[0]/island.length, y + pt[1]/island.length], [0, 0]);
      const inner = island.map(([x, y]) => [cx + .76 * (x - cx), cy + .76 * (y - cy)]);
      contour(ctx, inner, "#80977d", "#8e936c");
    }
    // Diamond and pennant silhouettes are also used in the map key.
    if (ownVisible) {
      const x = 77, y = 97;
      ctx.fillStyle = "#f7edd1"; ctx.fillRect(x-9, y-9, 18, 18);
      contour(ctx, [[x,y-11],[x+9,y],[x,y+11],[x-9,y]], "#215347", "#193c36");
      contour(ctx, [[x,y-5],[x+4,y],[x,y+5],[x-4,y]], "#a3f1d8", "#a3f1d8");
    }
    const x = 168, y = 45;
    inkShape(ctx, p => { p.moveTo(x-3, y+10); p.lineTo(x-3, y-12); }, null, "#4d332d", 2.8);
    contour(ctx, [[x-2,y-11],[x+14,y-7],[x+2,y-1],[x-2,y-2]], "#9a432f", "#583729");
  }

  function mapTable(title, covered, ownVisible) {
    const board = covered
      ? '<div class="port-map-covered"><span>Mapa zakryta</span></div>'
      : '<canvas data-own="' + ownVisible + '"></canvas>';
    return '<div class="port-table"><p class="port-table-title">' + title + '</p>' + board + '</div>';
  }

  const mapFeedback = [
    [
      "Trafnie. Twoja mapa pokazuje Żniwiarza IV. Na jego stole nie ma znacznika twojego slupa. Gdy osiągnie stopień V, sprawdź oba stoły jeszcze raz.",
      "Spójrz na stół Żniwiarza IV. Widać na nim jego własną banderę. Twojej pozycji jeszcze nie zna z mapy, choć jako emisariusz Zbieraczy Złota widzisz jego znacznik.",
      "To twoja załoga widzi Żniwiarza IV. Jego flaga ujawnia go innym załogom, a do wykrywania emisariuszy na własnej mapie potrzebuje stopnia V."
    ],
    [
      "Spójrz na drugi stół. Żniwiarz V widzi już pozycje aktywnych emisariuszy. Twoja flaga Zbieraczy Złota sprawia, że jesteś wśród nich.",
      "Trafnie. Ty nadal widzisz Żniwiarza, a na jego stole pojawił się twój znacznik. O twojej widoczności decyduje połączenie jego stopnia V i twojej flagi emisariusza.",
      "Twoja mapa nadal pokazuje Żniwiarza. Osiągnięcie stopnia V dodatkowo ujawnia mu twoją pozycję, bo płyniesz jako emisariusz Zbieraczy Złota."
    ]
  ];

  lessons.widocznosc = {
    question: "Czy na drugim stole map widać twój slup?",
    choices: ["Tylko my widzimy rywala", "Widzimy się nawzajem", "Tylko Żniwiarz widzi rywala"],
    variants: [
      { label: "Żniwiarz IV", situation: "Płyniesz po High Seas jako emisariusz Zbieraczy Złota. Na twoim stole map widnieje Żniwiarz IV stopnia. Nie masz oznaczonego skarbu ani dodatkowej flagi ujawniającej pozycję." },
      { label: "Żniwiarz V", situation: "Pozycje statków i twoja flaga Zbieraczy Złota pozostały takie same. Żniwiarz osiągnął V stopień. Przewidź, co pokazuje teraz każdy ze stołów." }
    ],
    render(board, { variant, choice }) {
      const covered = choice === null;
      board.innerHTML = '<div class="port-chart"><div class="port-tables">' +
        mapTable("Twój stół", false, true) + mapTable("Stół Żniwiarza " + (variant === 0 ? "IV" : "V"), covered, variant === 1) +
        '</div><p class="port-map-key"><span><i class="port-own-symbol"></i>Twój slup</span><span><i class="port-foe-symbol"></i>Żniwiarz</span></p></div>';
      for (const canvas of board.querySelectorAll("canvas")) drawSea(canvas, canvas.dataset.own === "true");
    },
    caption(variant, choice) {
      if (choice === null) return "Twój stół pokazuje oba statki. Wybierz odpowiedź, aby odsłonić stół Żniwiarza.";
      return variant === 0 ? "Twój stół pokazuje oba statki. Stół Żniwiarza IV pokazuje tylko jego własny statek." :
        "Oba stoły pokazują oba statki. Na stole Żniwiarza V widać teraz romb oznaczający twój slup.";
    },
    result(variant, choice) { return mapFeedback[variant][choice]; }
  };
})();
