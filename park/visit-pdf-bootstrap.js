"use strict";
(() => {
 const base = new URL(".", document.currentScript.src);
 let loading;
 function include(name) {
  return new Promise((resolve, reject) => {
   const script = document.createElement("script");
   script.src = new URL(name, base).href;
   script.onload = resolve;
   script.onerror = () => { script.remove(); reject(new Error("PDF scripts unavailable")); };
   document.head.append(script);
  });
 }
 window.ParkPdfLoader = {
  async generate(plan) {
   if (!loading) {
    loading = Promise.all([
     window.PDFLib ? null : include("vendor/pdf-lib.min.js"),
     window.fontkit ? null : include("vendor/fontkit.umd.min.js"),
    ]).then(() => window.ParkPdf ? null : include("visit-pdf-browser.js?v=transit-1"))
      .catch(e => { loading = null; throw e; });
   }
   await loading;
   return window.ParkPdf.generate(plan);
  },
 };
})();
