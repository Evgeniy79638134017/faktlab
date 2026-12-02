(() => {
  "use strict";

  const filters = document.querySelector("#guide-filters");
  const jumps = document.querySelector("#topic-jumps");
  const query = document.querySelector("#guide-query");
  const reset = document.querySelector("#guide-reset");
  const count = document.querySelector("#guide-count");
  const empty = document.querySelector("#guide-empty");
  const buttons = [...filters.querySelectorAll("button[data-topic]")];
  const normalize = (text) => text.normalize("NFKC").toLocaleLowerCase("ru").replace(/ё/g, "е");
  const tokenize = (text) => normalize(text).match(/[\p{L}\p{N}]+/gu) || [];
  // Basic case endings, not a dictionary. Keep short words intact.
  const stem = (word) => {
    const form = word.replace(/(?:ыми|ими|ого|его|ому|ему|ами|ями|ая|яя|ое|ее|ые|ие|ую|юю|ой|ей|ый|ий|ых|их|ам|ям|ах|ях|ом|ем|ов|ев|а|я|ы|и|у|ю|е|о|й|ь)$/u, "");
    return form.length >= 4 && /^[а-я]+$/u.test(word) ? form : word;
  };
  const groups = [...document.querySelectorAll("[data-group]")].map((element) => ({
    element,
    topic: element.dataset.group,
    cards: [...element.querySelectorAll("[data-search]")].map((card) => ({
      element: card,
      text: normalize(card.dataset.search),
      forms: new Set(tokenize(card.dataset.search).map(stem)),
    })),
  }));
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);
  let topic = "all";

  function update() {
    const words = tokenize(query.value).map((word) => [word, stem(word)]);
    let found = 0;
    for (const group of groups) {
      let shown = 0;
      for (const card of group.cards) {
        const match = (topic === "all" || topic === group.topic) &&
          words.every(([word, form]) => card.text.includes(word) || card.forms.has(form));
        card.element.hidden = !match;
        if (match) shown++;
      }
      group.element.hidden = shown === 0;
      found += shown;
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.topic === topic));
    }
    const message = "Найдено: " + found + " из " + total;
    if (count.textContent !== message) count.textContent = message;
    empty.hidden = found !== 0;
  }

  filters.addEventListener("submit", (event) => { event.preventDefault(); update(); });
  query.addEventListener("input", update);
  reset.addEventListener("click", () => {
    query.value = "";
    topic = "all";
    update();
    query.focus();
  });
  for (const button of buttons) {
    button.addEventListener("click", () => {
      topic = button.dataset.topic;
      update();
    });
  }
  window.addEventListener("pageshow", update);
  update();
  const topics = filters.querySelector(".guide-topics");
  if (topics && matchMedia("(min-width: 44rem)").matches) topics.open = true;
  filters.hidden = false;
  jumps.hidden = true;
})();
