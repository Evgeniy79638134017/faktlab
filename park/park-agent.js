/* Offline assistant. The catalogue mirrors the public demo and its guide; it is not a live schedule. */
"use strict";
(() => {
  const ID = "park-agent-dialog";
  const MAP = "https://2gis.ru/blagoveshensk/geo/70000001044241762";
  const GUIDE = "guide/index.html";
  const PLAN = ["Спланировать визит", "#plan"];
  const PDF = ["План визита и PDF", "#plan"];
  const QUESTS = ["Посмотреть семейные квесты", "#quests"];
  const VISIT = ["Перед поездкой", "#visit"];
  const MAP_LINK = ["Ориентир в 2ГИС · питомник", MAP];
  const PHONE_LINK = ["Позвонить в парк", "tel:+79145539900"];
  const guide = (slug) => ["Гид: подробности", "guide/articles/" + slug + ".html"];
  const PRICE = "Стоимость экскурсий, занятий и аренды уточните у парка. PDF поможет спланировать поездку; он не подтверждает цену и бронь.";

  // Entries: ID, heading, Russian search patterns, answer, guide slug, next action.
  const facts = [
    ["hours", "График и сезон", /санитарн|последнее число|график|расписан|режим работ|час[ыао] |до скольк|во скольк|откры[тве]|закры[тве]|работа(?:ет|ют|ете)|понедельник|вторник|сред[уы]|четверг|пятниц|суббот|воскресен|сегодня|завтра|послезавтра|празднич|выходн|сезон|когда (?:можно|лучше) приеха/,
      "В сезон парк открыт со вторника по субботу, с 9:00 до 18:00. Последнее число каждого месяца — санитарный день. Дату открытия и возможные изменения на день визита уточните у парка.", "grafik-parka", VISIT],
    ["address", "Адрес и гостевой вход", /адрес|нагорн|объездн|ворот|въезд|вход(?:а|у|ом|е)?(?: |$)|как (?:доехать|добраться|дойти)|проезд|где (?:вы(?: |$)|наход|это(?: |$)|парк(?: |$)|он(?: |$)|располо)|местополож|координат|навигатор|как найти|маршрут до|на чем доехать/,
      "Парк находится в Благовещенске, на улице Нагорной. В 2ГИС по ссылке отмечен питомник «Я чувствую». Для въезда или прогулки попросите у парка точную метку гостевого входа.", "gde-vhod", MAP_LINK],
    ["bus", "Автобус", /автобус|маршрутк|остановк|общественн.{0,12}транспорт|номер.{0,12}маршрут|(?:^| )16\s*с(?: |$)/,
      "В 2026 году к парку можно было доехать на сезонном автобусе № 16с от остановки «Богдана Хмельницкого» (ДОРА) в сторону садов мебельной фабрики. Перед поездкой проверьте расписание на нужную дату и спросите в парке, где лучше выйти.", "na-avtobuse", MAP_LINK],
    ["parking", "Парковка", /парков|паркинг|(?:стави|остави)ть (?:машин|авто)|машину поставить|стоянк|(?:ехать|приехать|подъехать) на (?:машин|авто(?:мобил| |$))/,
      "На территории есть парковка. Точный поворот к гостевому въезду, условия парковки и наличие мест на день визита не могу подтвердить.", "parkovka", MAP_LINK],
    ["free", "Самостоятельная прогулка", /бесплат|вход платн|платн[а-я]* вход|вход стоит|платить за вход|плата за вход|билет|без (?:предварительной )?записи|(?:стоимость|цена|сколько стоит) (?:[а-я]+ ){0,2}вход|(?:без (?:брони|записи)|нужно ли записываться|по записи).*?(?:гуля|прогул|вход)|(?:гуля|прогул).*?(?:запис|брон)/,
      "Самостоятельная прогулка бесплатна и обычно не требует записи. Перед выездом уточните, открыт ли парк в этот день. Экскурсии и мастер-классы проводят по предварительной записи.", "besplatnyy-vhod", PLAN],
    ["price", "Стоимость и условия", /цен[аыуе]|прайс|тариф|стоимост|сколько (?:сто[ия]т|платить|денег|будет по деньгам|обойд[еуы]тся)|почем|платн|оплат|предоплат|возврат.{0,10}денег|рубл|дорого|дешев|бюджет|скидк|смет/,
      PRICE, "besplatnyy-vhod", PDF],
    ["booking", "Запись и бронь", /записат|запишите|запись|записыв|заброни|брон[ьи]|брониров|заявк|есть ли мест|свободн[а-я]* (?:мест|слот|дат)|как попаст/,
      "Позвоните в парк, чтобы записаться на экскурсию, мастер-класс или забронировать беседку. Назовите желаемую дату и сколько вас будет. Чат не подтверждает бронь.", "progulka-vdvoem", PHONE_LINK],
    ["school", "Экскурсии", /экскурс|экскурсовод|(?:школь|ученик)|(?:с|для|целым|наш) класс(?:ом|а|у)?(?: |$)|групп[аыуе]|урок.{0,20}растен|гидом/,
      "Экскурсии проходят по записи. Среди тем для школьников в гиде указаны редкие растения Приамурья, ароматные травы и хвойные. Длительность, состав программы и условия для вашей группы уточните у парка.", "shkolnaya-ekskursiya", PLAN],
    ["pair", "Экскурсия для двоих", /(?:экскурс|гидом).*?(?:нас двое|двоих|вдвоем|двух|на 2|для 2)|(?:двое|двоих|вдвоем|для двоих).*?(?:экскурс|гидом)/,
      "Экскурсии проводят по записи. Отдельную экскурсию для двоих не могу подтвердить. Спросите, можно ли заказать её или присоединиться к группе.", "ekskursiya-na-dvoih", PLAN],
    ["classes", "Мастер-классы", /мастер\s*класс|мастеркласс|заняти[еяй]|урок|творческ.{0,15}программ/,
      "В парке проводят детские мастер-классы по записи. Какие занятия будут доступны и на какой возраст они рассчитаны, уточните у парка.", "master-klassy", PLAN],
    ["quests", "Семейные квесты", /квест|детектив|тайн.{0,10}радио|бюро.{0,15}запах|шифр.{0,15}троп/,
      "В план можно добавить «Бюро пропавших запахов», «Тайное радио парка» или «Шифр босоногой тропы». Это сценарии для семейного визита: дату и возможность провести квест подтверждает парк.", "s-detmi", QUESTS],
    ["family", "Семейная зона и беседка", /беседк|мангал|шашлык|аренд|семейн(?:ая|ой|ую|ой) зон|угол[ьъ]|сво(?:ю|я|ими) (?:еду|еда|продукт)|привезти (?:еду|продукт)/,
      "Семейную зону с беседкой и мангалом описывали в репортаже. Её бронируют отдельно. Доступность, вместимость и правила для еды и мангала на день визита уточните у парка.", "semejnaya-besedka", PLAN],
    ["pool", "Бассейн", /бассейн|купани|выкупат|купат|плават|поплават/,
      "Бассейн упоминали как часть семейной зоны. Не могу подтвердить, открыт ли он, кому доступен и входит ли купание в бронь. Если едете ради бассейна, уточните это у парка.", "basseyn-v-parke", PLAN],
    ["birthday", "День рождения", /день рожден|дня рожден|именин|детск.{0,10}праздник|днюх/,
      "Не могу подтвердить готовую программу дня рождения. У парка можно уточнить, получится ли совместить встречу с экскурсией или мастер-классом по записи.", "detskiy-den-rozhdeniya", PLAN],
    ["event", "Выезд команды", /корпоратив|тимбилдинг|выезд команды|коллектив|мероприят|свадьб|банкет/,
      "В репортаже упоминались выезды команд в парк. Принимает ли парк мероприятие вашего формата, свободна ли площадка и что входит в программу, уточните до приглашения гостей.", "korporativ-na-prirode", PLAN],
    ["access", "Маршрут с коляской", /коляск|безбарьер|без ступен|пандус|маломобильн|инвалид|на кресле|доступност|ступен|покрыти|уклон/,
      "Не могу подтвердить безбарьерный маршрут от парковки до дорожек и туалета. Для кресла-коляски или детской коляски попросите у парка фото маршрута и уточните уклоны, ступени и покрытие.", "s-kolyaskoy", VISIT],
    ["facilities", "Туалет, вода и отдых", /туалет|уборн|санузел|питьев|вод[ауы]|попит|в тени|тен[ьи]|скамей|лавоч|посидет|мест.{0,12}отдых|пикник|термос|перекус|кафе|столов/,
      "В парке есть места для отдыха; в репортаже упоминали модульные туалеты. Работающий туалет на день визита, питьевую воду, кафе и место в тени без брони не могу подтвердить. Воду можно взять с собой.", "tualet-voda-otdyh", VISIT],
    ["dogs", "Прогулка с собакой", /собак|питомц|пес|повод|намордник|животн/,
      "Не могу подтвердить допуск собак, в том числе на поводке. Спросите у парка о правилах и разрешённых зонах до поездки. Порядок входа с собакой-проводником лучше уточнить отдельно.", "v-park-s-sobakoy", VISIT],
    ["rain", "Прогулка после дождя", /дожд|непогод|ливен|мокр|размок|гряз|погод|перенос|отмен/,
      "Не могу подтвердить состояние дорожек после дождя. Дождь сам по себе не означает отмену экскурсии: уточните это у того, кто подтвердил запись.", "posle-dozhdya", VISIT],
    ["barefoot", "Тактильная дорожка", /босик|бос[ыао]|разув|разут|тактильн|босых ног/,
      "В парке показывали тактильную дорожку для прогулок босиком. Открыт ли этот участок в день поездки, особенно после дождя, уточните у парка.", "dorozhka-bosikom", PLAN],
    ["flowers", "Цветение и пруд", /цветет|цветут|цветен|цветоч|цвет[ыок]|кувшин|лотос|пруд|венерин|башмач|лил[иь]|прострел|распуст/,
      "В репортаже показывали пруд с кувшинками и посадки редких растений. Текущее цветение, в том числе лотоса, не могу подтвердить. Если едете ради определённого растения, попросите у парка свежее фото.", "cvetenie-v-parke", PLAN],
    ["scents", "Ароматная клумба", /аромат|нюхат|понюхат|запах|клумб|мят[аыуе]|шалфей|шалфе[яю]|трогат|потрогат/,
      "В парке есть сенсорная клумба. В репортаже показывали яблочную и шоколадную мяту, а в гиде упоминается шалфей. На месте спросите, какие растения можно трогать.", "sensornaya-klumba", PLAN],
    ["tea", "Чай из самовара", /(?:^| )ча[йяюе](?: |$)|чаепити|самовар/,
      "Травяным чаем из самовара угощали после школьных экскурсий. Не могу подтвердить, можно ли прийти только на чай и входит ли он в выбранную программу.", "chay-iz-samovara", PLAN],
    ["berries", "Сбор ягод", /ягод|поспел|поспева|урожа/,
      "В материалах парка описаны самостоятельный сбор ягод и покупка уже собранных. Это сезонное занятие. Что поспело и открыт ли сбор, уточните у парка.", "sbor-yagod", PLAN],
    ["quiet", "Тихая прогулка", /тих[аои]|тишин|шум|громк|без люд|без толп|спокойно|уедин|мало люде/,
      "Можно выбрать самостоятельную прогулку. Не могу подтвердить тихие часы или маршрут без ярких запахов. У парка можно уточнить, когда меньше групп и можно ли обойти ароматные клумбы.", "tihaya-progulka", VISIT],
    ["children", "Прогулка с детьми", /с детьми|ребенк|ребенок|для детей|с малыш|детям|детск|семь[ейю]/,
      "Для семейного визита можно выбрать самостоятельную бесплатную прогулку и посмотреть клумбы или пруд. Для занятий с ведущим нужна запись; программу и возраст участников уточните у парка.", "s-detmi", PLAN],
    ["nursery", "Парк и питомник", /питомник|саженц|рассад|купить.*?растен/,
      "В 2ГИС есть карточка питомника «Я чувствую». Если едете гулять, спросите, где вход в парк. За саженцами лучше ехать после звонка: уточните наличие и место выдачи.", "pitomnik-i-sazhency", MAP_LINK],
    ["contacts", "Как связаться с парком", /(?:^| )(?:телефон[а-яa-z0-9_]*|контакт[а-яa-z0-9_]*|позвони[а-яa-z0-9_]*|куда звони[а-яa-z0-9_]*|как звони[а-яa-z0-9_]*|связаться|как (?:вам |в парк )?написать|куда написать|мессенджер[а-яa-z0-9_]*|номер парка|чат парка|max|макс)(?: |$)/,
      "Позвоните в парк: +7 (914) 553-99-00. По этому номеру можно узнать, есть ли места на экскурсию, сколько она стоит и где найти гостевой вход.", "gde-vhod", PHONE_LINK],
    ["reviews", "Отзывы и фото", /отзыв|фото|фотограф|снимк|2 ?гис|2gis|дубльгис/,
      "По ссылке в 2ГИС открывается карточка питомника «Я чувствую». Если ищете фото именно парка, начните с цифровой прогулки на сайте.", "otzyvy-i-foto", MAP_LINK],
    ["overview", "Что посмотреть", /что (?:посмотр|поделат|интересн|там есть|это за)|чем заня|сенсорн.{0,10}парк|чувствую|погулять|прогулк|сколько времени|время на осмотр/,
      "В парке можно посмотреть сенсорные клумбы и пруд. В материалах также показана тактильная дорожка; её доступность уточните перед поездкой. Самостоятельная прогулка бесплатна.", "o-sensornom-parke", PLAN]
  ].map(([id, title, pattern, text, slug, action]) => ({ id, title, pattern, text, source: guide(slug), action }));

  const namedQuests = [
    ["aroma", "Бюро пропавших запахов", /(?:^| )бюро (?:пропавш[а-я]+ )?запах[а-я]*(?: |$)/,
      "Семья сравнивает ароматы и рисунки листьев, а в финале подбирает подписи к образцам. Можно участвовать по рисункам, не нюхая. Ориентир — 35–45 минут."],
    ["sound", "Тайное радио парка", /(?:^| )тайн[а-я]* радио(?: парка)?(?: |$)/,
      "На трёх остановках семья отмечает звуки на карте, а в финале угадывает, откуда они. Записывать звуки на телефон не нужно. Ориентир — 25–35 минут."],
    ["texture", "Шифр босоногой тропы", /(?:^| )шифр босоног[а-я]* троп[а-я]*(?: |$)/,
      "Семья сравнивает фактуры и придумывает для них знаки. В финале можно на ощупь узнать образец из мешочка. Разуваться не обязательно. Ориентир — 25–35 минут."],
  ].map(([code, title, pattern, text]) => ({
    id: "quest-" + code, title, pattern,
    text: text + " Дату и возможность провести квест подтвердит парк.",
    source: ["Все семейные квесты", "#quests"],
    action: ["Добавить квест в план", "#plan", code],
  }));
  const questTopics = new Set(["quests", "scents", "barefoot", "children", "overview"]);

  const sensitive = /здоров|медицин|медсовет|леч[еиу]|лечит|лечат|вылеч|терап|реабилита|диагноз|бол[еи][зит]|врач|лекарств|таблет|противопоказ|аллерг|астм|давлени|беремен|инфаркт|эпилеп|укус|отрав|травм|аутиз|(?:^| )рас(?: |$)|сенсорн.{0,10}перегруз|депресс|тревож|стресс|болит|диабет|бронхит|полезн.{0,12}(?:сну|организ|нерв)/;
  const personal = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?\d[\s().–—-]*){10,}|мой номер|мой телефон|меня зовут|код из смс/i;
  const fallback = {
    id: "unknown", title: "Нужно уточнить",
    text: "Не могу подтвердить это по материалам сайта и гида. Если ответ важен для поездки, уточните его у парка.",
    source: ["Открыть гид", GUIDE], action: VISIT
  };
  const medical = {
    id: "medical", title: "Вопрос о здоровье",
    text: "Я рассказываю о парке и не даю медицинских советов. Вопрос о здоровье лучше обсудить с врачом.",
    action: VISIT
  };
  const noPersonal = {
    id: "privacy", title: "Без контактов",
    text: "Не вводите телефон, почту и другие личные данные. Задайте вопрос о парке без них.",
    action: VISIT
  };
  const quick = [
    ["Как доехать", "Где гостевой вход и парковка?"],
    ["График", "Когда парк открыт?"],
    ["Вход и оплата", "Вход бесплатный? Сколько стоят платные занятия?"],
    ["Что посмотреть", "Что посмотреть в парке?"],
    ["Экскурсии", "Какие есть экскурсии и как записаться?"],
    ["Квесты", "Какие есть семейные квесты?"],
    ["Связаться", "Куда позвонить в парк?"],
    ["Доступность", "Можно ли с коляской и есть ли туалет?"]
  ];
  const normalize = (s) => s.toLowerCase().replace(/ё/g, "е").replace(/[^а-яa-z0-9]+/g, " ").trim();

  function search(raw) {
    if (personal.test(raw)) return [noPersonal];
    const result = new Map();
    const add = (entry) => result.set(entry.id, entry);
    const chunks = raw.toLowerCase().replace(/ё/g, "е")
      .split(/[\n,;?!]+|[.]+(?=\s|$)|\s+(?:а также|а еще|и еще|а если|а|и|или|плюс)\s+/)
      .map(normalize).filter(Boolean);
    const whole = normalize(raw);

    for (const part of chunks) {
      const salute = /^(?:здравствуй(?:те)?|привет|добрый (?:день|вечер)|спасибо|пожалуйста|подскажите|скажите|и как|и где|парк|там|а там|это возможно|для детей|на сегодня)$/;
      if (salute.test(part)) continue;
      if (sensitive.test(part)) { add(medical); continue; }
      let matched = facts.filter((entry) => entry.pattern.test(part));
      const exactQuests = namedQuests.filter((entry) => entry.pattern.test(part));
      if (exactQuests.length) {
        matched = [...exactQuests, ...matched.filter(({ id }) => !questTopics.has(id))];
      }
      const has = (id) => matched.some((entry) => entry.id === id);
      if (!has("pair") && /(?:^| )(?:нас двое|для двоих|вдвоем)(?: |$)/.test(part) && /экскурс|гидом/.test(whole)) {
        matched.push(facts.find((entry) => entry.id === "pair"));
      }
      if (has("free") && !/адрес|где|как добрат|навигат|нагорн/.test(part)) {
        matched = matched.filter(({ id }) => id !== "address" && (id !== "price" || /платн.{0,15}(?:занят|экскурс)|за что|отдельно/.test(part)));
      }
      if (has("contacts") && !/где|вход|въезд|как добрат|график|в какое время/.test(part)) matched = matched.filter(({id}) => id !== "address");
      if ((has("bus") || has("nursery")) && !/вход|въезд|адрес парка/.test(part)) matched = matched.filter(({ id }) => id !== "address");
      if (has("hours") && /сад|дорожк|бассейн|цвет|ягод/.test(part) && !/парк.{0,10}(?:работа|откры)|(?:работа|откры).{0,10}парк|график парка/.test(part) && matched.length > 1) {
        matched = matched.filter(({ id }) => id !== "hours");
      }
      if (matched.length > 1) {
        matched = matched.filter(({ id }) => id !== "overview" &&
          (id !== "school" || (!has("pair") && (!has("tea") || /какие экскурсии|темы экскурси|длительность экскурси/.test(part)))) &&
          (id !== "children" || !["classes", "birthday", "access", "school", "quiet"].some(has)) &&
          (id !== "event" || !has("birthday")) && (id !== "booking" || !has("free")));
      }
      if (matched.length) matched.forEach(add);
      else if (!/^(?:можно ли|нужно ли|как туда|что делать|парк на нагорной)$/.test(part)) add(fallback);
    }
    if (result.has("pair")) result.delete("school");
    if (!result.size) add(fallback);
    return [...result.values()].sort((a, b) => Number(a.id === "unknown") - Number(b.id === "unknown"));
  }

  function mount() {
    if (document.getElementById(ID)) return;
    const node = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    };
    const button = (className, text) => {
      const el = node("button", className, text);
      el.type = "button";
      return el;
    };
    const trigger = button("park-agent-launch", "Спросить о парке");
    trigger.hidden = true;
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", ID);
    const dialog = node("dialog", "park-agent");
    dialog.id = ID;
    dialog.setAttribute("aria-labelledby", ID + "-title");
    dialog.setAttribute("aria-describedby", ID + "-about");
    const shell = node("div", "park-agent-shell");
    const header = node("header", "park-agent-head");
    const title = node("h2", "", "Помощник по парку");
    title.id = ID + "-title";
    title.tabIndex = -1;
    title.setAttribute("autofocus", "");
    const closeButton = button("park-agent-close", "×");
    closeButton.setAttribute("aria-label", "Закрыть помощника");
    header.append(title, closeButton);

    const body = node("div", "park-agent-body");
    const intro = node("p", "park-agent-about", "Я отвечаю по материалам сайта и гида. Я не оператор: чат не отправляет сообщения администрации и не бронирует.");
    intro.id = ID + "-about";
    const topics = node("div", "park-agent-topics");
    topics.setAttribute("role", "group");
    topics.setAttribute("aria-label", "Быстрые темы");
    const output = node("div", "park-agent-results");
    output.setAttribute("aria-live", "polite");
    output.setAttribute("aria-atomic", "false");
    body.append(intro, topics, output);

    const form = node("form", "park-agent-form");
    form.setAttribute("autocomplete", "off");
    const label = node("label", "", "Ваш вопрос о парке");
    const input = node("input", "park-agent-input");
    input.id = ID + "-question";
    input.type = "text";
    input.maxLength = 400;
    input.required = true;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("enterkeyhint", "search");
    input.placeholder = "Где вход и есть ли парковка?";
    label.htmlFor = input.id;
    const entry = node("div", "park-agent-entry");
    const submit = button("park-agent-submit", "Спросить");
    submit.type = "submit";
    const privacy = node("small", "park-agent-privacy", "Не вводите личные данные.");
    privacy.id = ID + "-privacy";
    input.setAttribute("aria-describedby", privacy.id);
    entry.append(input, submit);
    form.append(label, entry, privacy);
    shell.append(header, body, form);
    dialog.append(shell);
    document.body.append(trigger, dialog);

    let opener, jumpTarget, pastIntro=false, inPlan=false, excursionTopic=false;
    function resolveQuestion(question) {
      const text = normalize(question);
      if (excursionTopic && /^(?:(?:а|и) )?(?:(?:можно|можно ли) )?(?:на двоих|для двоих|вдвоем|нас двое)$/.test(text)) {
        return "Экскурсия для двоих";
      }
      return question;
    }
    function rememberTopic(entries) {
      excursionTopic = entries.some(record => ["school","pair"].includes(record.id));
    }
    function approvedMax() {
      const address = document.querySelector("a[data-max-contact]")?.getAttribute("href");
      return typeof address === "string" && /^https:\/\/max\.ru\/(?:u\/[A-Za-z0-9_-]{59}|id(?:[0-9]{10}|[0-9]{12})_bot)$/.test(address)
        ? ["Написать в MAX", address] : null;
    }
    function placeLauncher() {
      trigger.hidden = !pastIntro || inPlan;
    }
    function reveal() {
      pastIntro=true;
      placeLauncher();
      window.removeEventListener("scroll", onScroll);
    }
    const approach = document.getElementById("approach");
    function onScroll() {
      if (!approach || approach.getBoundingClientRect().bottom <= innerHeight * 0.7 || scrollY >= Math.min(650, innerHeight * 0.75)) reveal();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    const planning = document.getElementById("plan");
    if (planning && "IntersectionObserver" in window) {
      new IntersectionObserver(([section]) => {
        inPlan=section.isIntersecting;
        placeLauncher();
      }).observe(planning);
    }
    onScroll();

    function open(from) {
      if (dialog.open) return;
      opener = from;
      jumpTarget = null;
      dialog.showModal();
      title.focus({ preventScroll: true });
    }

    function link([text, href, quest]) {
      const el = node("a", "", text);
      el.href = href;
      if (href === "#plan" && ["aroma", "sound", "texture"].includes(quest)) {
        el.dataset.planSource = "quest-card";
        el.dataset.planKind = "tour";
        el.dataset.planQuest = quest;
      }
      if (href[0] === "#") {
        el.addEventListener("click", () => {
          jumpTarget = document.querySelector(href + " h2") || document.querySelector(href);
          dialog.close();
        });
      } else if (href === MAP) {
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        el.setAttribute("aria-label", text + " (откроется в новой вкладке)");
      } else if (href.startsWith("https://max.ru/")) {
        el.rel = "noreferrer";
      }
      return el;
    }
    function answer(question) {
      if (!question.trim()) return;
      question = resolveQuestion(question);
      const entries = search(question);
      rememberTopic(entries);
      const cards = entries.map((record) => {
        const card = node("section", "park-agent-card");
        card.append(node("h3", "", record.title), node("p", "", record.text));
        const links = node("div", "park-agent-links");
        if (record.source) {
          const source = link(record.source);
          if (record.source[0] === "Гид: подробности") source.setAttribute("aria-label", "Гид: " + record.title.toLowerCase());
          links.append(source);
        }
        if (record.action) {
          const action = link(record.action);
          if (record.action[1] === PHONE_LINK[1]) links.prepend(action); else links.append(action);
        }
        if (record.id === "contacts") {
          const max = approvedMax();
          if (max) links.append(link(max));
        }
        card.append(links);
        return card;
      });
      // Replace in place; never render or store the guest's free-form input.
      output.replaceChildren(...cards);
      body.scrollTop = Math.max(0, body.scrollTop + output.getBoundingClientRect().top - body.getBoundingClientRect().top - 8);
    }
    quick.forEach(([name, question]) => {
      const item = button("park-agent-topic", name);
      item.addEventListener("click", () => answer(question));
      topics.append(item);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const question = input.value;
      input.value = "";
      answer(question);
    });
    trigger.addEventListener("click", () => open(trigger));
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      input.value = "";
      excursionTopic = false;
      output.replaceChildren();
      body.scrollTop = 0;
      if (jumpTarget) {
        if (!jumpTarget.hasAttribute("tabindex")) jumpTarget.tabIndex = -1;
        jumpTarget.focus({ preventScroll: true });
      } else if (opener?.getClientRects().length) {
        opener.focus({ preventScroll: true });
      }
      jumpTarget = opener = null;
    });
    document.addEventListener("click", (event) => {
      const external = event.target.closest?.("[data-open-park-agent]");
      if (!external || external.matches(":disabled")) return;
      event.preventDefault();
      open(external);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
