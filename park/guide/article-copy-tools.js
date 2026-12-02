(() => {
  "use strict";
  const checklist = document.querySelector(".article-checklist");
  const trigger = checklist?.querySelector("[data-copy-park-checklist]");
  const feedback = checklist?.querySelector("[data-copy-park-status]");
  if (!trigger || !feedback || typeof navigator.clipboard?.writeText !== "function") return;
  trigger.hidden = false;
  trigger.addEventListener("click", async () => {
    const heading = checklist.querySelector("h2").textContent.trim();
    const items = Array.from(checklist.querySelectorAll("li"),item=>"• "+item.textContent.trim());
    const url = document.querySelector('link[rel="canonical"]')?.getAttribute("href") ||
      window.location.href.split("#")[0];
    try {
      await navigator.clipboard.writeText([heading,...items,"",url].join("\n"));
      feedback.textContent = "Памятка скопирована.";
    } catch {
      feedback.textContent = "Не удалось скопировать автоматически. Выделите нужные строки и скопируйте их.";
    }
  });
})();
