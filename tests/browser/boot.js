([hash, mode, ...scripts]) => {
  const x = new XMLHttpRequest();
  x.open("GET", "/", false);
  x.send();
  history.replaceState(null, "", "/" + hash);
  window.__ptMode = mode;
  window.__errs = [];
  window.__src = scripts;
  document.open();
  document.write(
    x.responseText.replace(/<script(?= )/gi, '<script charset="utf-8"').replace(
      /<head[^>]*>/i,
      (h) =>
        `${h}<script>
            // Opening the document drops the listeners from before.
            addEventListener("error", (e) => {
              const text = String(e.error?.stack || e.message);
              __errs.push("uncaught: " + text.slice(0, 400));
            });
            for (const s of __src) (0, eval)(s);
          </${"script"}>`
    )
  );
  document.close();
};
