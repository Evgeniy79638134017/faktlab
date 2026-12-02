/* Browser-only visit plan. The page supplies the PDFLib and fontkit UMD globals. */
(function (win, doc) {
  "use strict";

  // Capture this now: currentScript is null once an event calls generate().
  const scriptURL = doc.currentScript && doc.currentScript.src;
  const root = scriptURL ? new URL(".", scriptURL) : null;
  const MAP = "https://2gis.ru/blagoveshensk/geo/70000001044241762";
  const TEL = "tel:+79145539900";
  const PHONE = "+7 (914) 553-99-00";
  const ASSETS = [
    "media/ParkSans.ttf", "media/pdf-park-cover.jpg",
    "media/pdf-park-family.jpg", "media/pdf-contact-qr.png",
  ];
  const W = 419.53, H = 595.28, M = 28, C = W - 2 * M;
  const MAX_BOTTOM = H - 47;
  const MONTHS = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря",
  ];
  const FORMATS = {
    walk: {
      title: "Свободная прогулка",
      step: "Запись на прогулку не нужна. Перед выездом уточните дату открытия сезона и попросите метку гостевого входа.",
      entry: ["Осмотритесь у входа", 10, "Выберите первую остановку и договоритесь, где встретиться."],
    },
    tour: {
      title: "Экскурсия или занятие",
      step: "Позвоните в парк. Назовите желаемую дату, число гостей и возраст детей. Согласуйте программу, длительность и стоимость, затем попросите метку места встречи.",
      entry: ["Сбор у входа", 10, "Заложите время на сбор группы; место встречи назовёт парк."],
      main: ["Экскурсия или занятие", 45, "Резерв для планирования. Длительность программы подтвердит парк."],
    },
    family: {
      title: "Семейный день в парке",
      step: "Позвоните в парк. Назовите дату и число гостей. Уточните доступность семейной зоны, стоимость и что можно привезти. Попросите метку гостевого входа.",
      entry: ["Сбор семьи у входа", 15, "Если место уже согласовано, уточните, как к нему пройти."],
      main: ["Пауза для семьи", 35, "Время на отдых и перекус, не длительность аренды."],
    },
    event: {
      title: "Встреча на природе",
      step: "Позвоните в парк. Назовите дату, размер группы и формат встречи. Согласуйте место, оснащение и стоимость до приглашения гостей. Попросите метку входа.",
      entry: ["Встреча гостей", 15, "Назначьте точку сбора и оставьте запас на приезд группы."],
      main: ["Время на встречу", 60, "Резерв в расписании, не условия аренды площадки."],
    },
  };
  const STOPS = {
    aromas: ["Ароматная клумба", 15, "Сравните ароматы. Трогайте растения только с разрешения."],
    barefoot: ["Тактильная дорожка", 15, "Попробуйте короткий участок, если дорожка сухая и открыта."],
    bloom: ["Пруд и цветение", 15, "Поищите кувшинки с дорожки. Что цветёт, зависит от сезона."],
    tea: ["Чайная пауза", 20, "Возьмите термос. Самовар обсудите с парком отдельно."],
    berries: ["Ягоды в сезон", 10, "Спросите, что созрело. Не собирайте ягоды без разрешения."],
    lesson: ["Занятие для детей", 30, "Резерв времени; само занятие согласуйте с парком отдельно."],
  };
  const QUESTS = {
    aroma: ["Бюро пропавших запахов", "35–45"],
    sound: ["Тайное радио парка", "25–35"],
    texture: ["Шифр босоногой тропы", "25–35"],
  };
  const own = (obj, key) => typeof key === "string"
    && Object.prototype.hasOwnProperty.call(obj, key);
  let assetPromise;

  function getAssets() {
    if (!root || !/^https?:$/.test(root.protocol) || root.origin !== win.location.origin) {
      throw new Error("Подключите visit-pdf-browser.js как обычный скрипт с того же сайта.");
    }
    if (!assetPromise) {
      assetPromise = Promise.all(ASSETS.map(async (path) => {
        const url = new URL(path, root);
        try {
          const response = await win.fetch(url.href, {
            method: "GET",
            mode: "same-origin",
            credentials: "same-origin",
            redirect: "error",
            referrerPolicy: "no-referrer",
          });
          if (!response.ok) throw new Error(String(response.status));
          return new Uint8Array(await response.arrayBuffer());
        } catch (error) {
          throw new Error("Не удалось загрузить файл для PDF: " + path, { cause: error });
        }
      })).catch((error) => {
        assetPromise = undefined; // A retry may succeed if the route or the connection just changed.
        throw error;
      });
    }
    return assetPromise;
  }

  function dateLabel(value) {
    if (value === "" || value == null) return "Дата пока не выбрана";
    const parts = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (parts) {
      const [year, month, day] = parts.slice(1).map(Number);
      const check = new Date(0);
      check.setUTCFullYear(year, month - 1, day);
      if (year > 0 && year === check.getUTCFullYear()
          && month === check.getUTCMonth() + 1 && day === check.getUTCDate()) {
        return "Желаемая дата: " + day + " " + MONTHS[month - 1] + " " + year + " г.";
      }
    }
    throw new RangeError("Укажите корректную дату в формате ГГГГ-ММ-ДД или оставьте поле пустым.");
  }

  function plan(input) {
    if (!input || !own(FORMATS, input.kind)) throw new TypeError("Выберите формат визита.");
    const { kind, guests, children } = input;
    if (!Number.isSafeInteger(guests) || guests < 1 || !Number.isSafeInteger(children)
        || children < 0 || children > guests) {
      throw new RangeError("Проверьте число гостей и детей.");
    }
    const chosen = Array.isArray(input.interests)
      ? [...new Set(input.interests.filter((key) => own(STOPS, key)))] : [];
    const example = chosen.length === 0;
    const priority = example ? ["aromas", "bloom"] : chosen;
    const format = FORMATS[kind];
    const { title, step } = format;
    const route = [format.entry];
    if (format.main) {
      route.push(kind === "tour" && priority.includes("lesson")
        ? [STOPS.lesson[0], format.main[1], format.main[2]] : format.main);
    }
    for (const key of priority) {
      if (key === "lesson" && kind === "tour") continue;
      if (key === "lesson" && kind === "walk") {
        route.push([STOPS.lesson[0], null, "По отдельной записи. Время и стоимость уточните у парка."]);
      } else {
        route.push(STOPS[key]);
      }
    }
    route.push(["Возвращение ко входу", 10, "Оставьте время на обратный путь по парку."]);
    const minutes = route.reduce((sum, [, time]) => sum + (time ?? 0), 0);
    const quest = own(QUESTS, input.quest) ? QUESTS[input.quest] : null;
    return { kind, guests, children, date: dateLabel(input.visit_date), priority,
      example, route, minutes, quest, title, step };
  }

  async function generate(input) {
    const data = plan(input);
    const lib = win.PDFLib;
    const kit = win.fontkit && (win.fontkit.default || win.fontkit);
    if (!lib || !lib.PDFDocument || !kit || typeof kit.create !== "function") {
      throw new Error("Для PDF подключите библиотеки PDFLib и fontkit.");
    }
    const [fontBytes, coverBytes, familyBytes, qrBytes] = await getAssets();
    const pdf = await lib.PDFDocument.create();
    pdf.registerFontkit(kit);
    const [font, cover, family, qr] = await Promise.all([
      pdf.embedFont(fontBytes, { subset: true }),
      pdf.embedJpg(coverBytes),
      pdf.embedJpg(familyBytes),
      pdf.embedPng(qrBytes),
    ]);
    pdf.setTitle("Ваш план визита · Сенсорный парк «Я чувствую»");
    pdf.setLanguage("ru");
    const rgb = (r, g, b) => lib.rgb(r / 255, g / 255, b / 255);
    const pine = rgb(23, 59, 46), ink = rgb(29, 54, 44), muted = rgb(63, 91, 77);
    const paper = rgb(247, 248, 239), pale = rgb(231, 238, 220), line = rgb(202, 216, 196);
    const lime = rgb(216, 236, 167), white = rgb(255, 255, 255);

    const rect = (page, x, t, w, h, color) => {
      page.drawRectangle({ x, y: H - t - h, width: w, height: h, color });
    };
    const width = (value, size) => font.widthOfTextAtSize(value, size);

    function wrap(value, size, maxWidth) {
      const rows = [];
      for (const part of String(value).split(/\r?\n/)) {
        const words = part.trim().split(/\s+/).filter(Boolean);
        let row = "";
        for (const word of words) {
          const joined = row ? row + " " + word : word;
          if (width(joined, size) <= maxWidth) { row = joined; continue; }
          if (row) { rows.push(row); row = ""; }
          if (width(word, size) <= maxWidth) { row = word; continue; }
          for (const char of word) {
            if (row && width(row + char, size) > maxWidth) { rows.push(row); row = ""; }
            row += char;
          }
        }
        rows.push(row);
      }
      return rows;
    }

    function text(page, value, t, opt = {}) {
      const { x = M, w = C, size = 11, lh = size * 1.26, color = ink, align = "left" } = opt;
      const rows = wrap(value, size, w);
      if (t + rows.length * lh > MAX_BOTTOM) {
        throw new Error("Недостаточно места на странице PDF.");
      }
      rows.forEach((row, i) => {
        if (!row) return;
        const dx = align === "right" ? w - width(row, size) : 0;
        page.drawText(row, { x: x + dx, y: H - t - size - i * lh, size, font, color });
      });
      return t + rows.length * lh;
    }

    function img(page, image, x, t, w, h) {
      const y = H - t - h;
      const scale = Math.max(w / image.width, h / image.height);
      const iw = image.width * scale, ih = image.height * scale;
      page.pushOperators(lib.pushGraphicsState(), lib.rectangle(x, y, w, h), lib.clip(), lib.endPath());
      page.drawImage(image, { x: x + (w - iw) / 2, y: y + (h - ih) / 2, width: iw, height: ih });
      page.pushOperators(lib.popGraphicsState());
    }

    function link(page, uri, x, t, w, h) {
      const annot = pdf.context.register(pdf.context.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [x, H - t - h, x + w, H - t],
        Border: [0, 0, 0],
        A: { Type: "Action", S: "URI", URI: lib.PDFString.of(uri) },
      }));
      page.node.addAnnot(annot);
    }

    function sheet() {
      const page = pdf.addPage([W, H]);
      rect(page, 0, 0, W, H, paper);
      return page;
    }

    function footer(page, n) {
      rect(page, M, H - 41, C, 0.6, line);
      const s = String(n);
      page.drawText(s, { x: (W - width(s, 9)) / 2, y: 19, size: 9, font, color: muted });
    }

    function heading(page, label, title) {
      text(page, label, 27, { size: 9, color: muted });
      return text(page, title, 48, { size: 27, color: pine }) + 12;
    }

    function action(page, top, label, value, uri) {
      rect(page, M, top, C, 40, pale);
      text(page, label, top + 5, { x: M + 11, w: C - 22, size: 9, color: muted });
      text(page, value, top + 17, { x: M + 11, w: C - 22, size: 13, color: pine });
      link(page, uri, M, top, C, 40);
    }

    // Page 1 · the guest's brief.
    const one = sheet();
    img(one, cover, M, 27, C, 136);
    text(one, "Сенсорный парк «Я чувствую» · фото парка", 169, { size: 8.7, color: muted });
    text(one, "ВАШ ПЛАН ВИЗИТА  /  БЛАГОВЕЩЕНСК", 191, { size: 9, color: muted });
    let t = text(one, data.title, 209, { size: 25, color: pine }) + 8;
    t = text(one, "Всего гостей: " + data.guests + "  ·  Взрослых: " + (data.guests - data.children)
      + "  ·  Детей: " + data.children, t, { size: 11.5 }) + 3;
    t = text(one, data.date, t, { color: muted }) + 12;
    rect(one, M, t, C, 65, pine);
    text(one, "На месте: около " + data.minutes + " мин", t + 9,
      { x: M + 12, w: C - 24, size: 13.5, color: lime });
    text(one, data.kind === "walk" ? "Свободная прогулка: 0 ₽" : "Стоимость уточните у парка",
      t + 30, { x: M + 12, w: C - 24, size: 11.5, color: white });
    text(one, data.kind === "walk" ? "Занятия и квесты согласуют отдельно."
      : "Парк подтверждает условия и итоговую сумму.", t + 47,
      { x: M + 12, w: C - 24, size: 9, color: white });
    t += 82;

    t = text(one, "Что взять с собой", t, { size: 16, color: pine }) + 5;
    const kitList = ["Удобная закрытая обувь, вода и одежда по погоде."];
    if (data.children) kitList.push("Для детей пригодятся перекус и сухие вещи.");
    if (data.priority.includes("barefoot")) kitList.push("Для тактильной дорожки возьмите полотенце.");
    if (data.priority.includes("tea")) kitList.push("Для чайной паузы захватите термос.");
    t = text(one, kitList.join(" "), t) + 13;
    if (data.quest) {
      t = text(one, "Квест по запросу: «" + data.quest[0] + "»", t, { size: 13, color: pine }) + 4;
      text(one, "Ориентир для квеста — " + data.quest[1]
        + " мин отдельно от маршрута. Парк подтверждает проведение и цену; квест не включён в стоимость визита.",
        t, { size: 10.5 });
    }

    // Page 2 · every chosen stop; time adds only counted stops.
    const two = sheet();
    t = heading(two, "ВАШ ПЛАН ВИЗИТА  /  МАРШРУТ", "Остановки в парке");
    t = text(two, data.example ? "Пример маршрута: интересы не выбраны."
      : "Маршрут по выбранным интересам.", t, { size: 10.3, color: muted }) + 7;
    const dense = data.route.length >= 8;
    for (const [index, [name, mins, detail]] of data.route.entries()) {
      const time = mins === null ? "Отдельно" : mins + " мин";
      const indexX = M + 4, nameX = M + 27, timeW = 62;
      rect(two, M, t, C, 0.55, line);
      text(two, String(index + 1).padStart(2, "0"), t + 4,
        { x: indexX, w: 21, size: 9, color: muted });
      text(two, time, t + 4,
        { x: W - M - timeW, w: timeW - 4, size: 9.7, color: pine, align: "right" });
      t = text(two, name, t + 3, { x: nameX, w: C - 27 - timeW - 5, size: 11.4, color: pine });
      t = text(two, detail, t + 1, { x: nameX, w: C - 32, size: 9.5,
        lh: dense ? 11 : 12, color: muted }) + (dense ? 2 : 5);
    }
    t = text(two, "Итого: около " + data.minutes + " мин", t + 8, { size: 14, color: pine }) + 4;
    text(two, data.quest ? "Без дороги до парка и квеста." : "Без дороги до парка.",
      t, { size: 10, color: muted });

    // Page 3 · exact next step and guest-initiated contact links.
    const three = sheet();
    t = heading(three, "ВАШ ПЛАН ВИЗИТА  /  КОНТАКТЫ", "Связаться с парком");
    img(three, family, M, t, C, 106);
    t = text(three, "Семейная прогулка · визуализация", t + 112,
      { size: 8.7, color: muted }) + 11;
    t = text(three, "Следующий шаг", t, { size: 16, color: pine }) + 4;
    t = text(three, data.step, t) + 5;
    if (data.quest) t = text(three, "Квест попросите подтвердить отдельно.", t, { size: 10.5 }) + 2;
    t = text(three, "В сезон: вт–сб, 9:00–18:00. Последнее число месяца — санитарный день.", t, { size: 10 }) + 2;
    t += 8;
    action(three, t, "Позвонить в парк", PHONE, TEL);
    t += 46;
    action(three, t, "Благовещенск, улица Нагорная", "Ориентир в 2ГИС · питомник «Я чувствую»", MAP);
    t += 51;

    const side = 92, codeX = M + 3, codeTop = t + 3;
    if (t + side + 6 > MAX_BOTTOM) throw new Error("Недостаточно места для QR-кода.");
    rect(three, M, t, side + 6, side + 6, white);
    const fit = qr.scaleToFit(side, side);
    three.drawImage(qr, {
      x: codeX + (side - fit.width) / 2, y: H - codeTop - (side + fit.height) / 2,
      width: fit.width, height: fit.height,
    });
    link(three, MAP, M, t, side + 6, side + 6);
    text(three, "QR-код: ориентир в 2ГИС", t + 18,
      { x: M + side + 18, w: C - side - 18, size: 12, color: pine });
    text(three, "На карте отмечен питомник. Точку входа в парк подскажут по телефону.", t + 39,
      { x: M + side + 18, w: C - side - 18, size: 10, color: muted });

    const rideX = M + side + 18, rideTop = t + 68, rideW = C - side - 18;
    const rideEnd = text(three, "Автобус № 16с: маршрут и сезонные рейсы", rideTop, { x: rideX, w: rideW, size: 10.2, color: pine });
    rect(three, rideX, rideEnd - 1, width("Автобус № 16с: маршрут и сезонные рейсы", 10.2), 0.6, pine);
    link(three, "https://faktlab.ru/park/guide/articles/na-avtobuse.html", rideX, rideTop, rideW, rideEnd - rideTop);

    [one, two, three].forEach((page, index) => footer(page, index + 1));
    const bytes = await pdf.save();
    return new win.Blob([bytes], { type: "application/pdf" });
  }

  win.ParkPdf = Object.freeze({ generate });
})(window, document);
