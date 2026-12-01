(() => {
  const chapters = {
    "#podejscie": "podejscie.html",
    "#utrzymanie-kata": "utrzymanie-kata.html",
    "#wyjscie-spod-ognia": "wyjscie-spod-ognia.html",
    "#slup-kontra-galeon": "slup-kontra-galeon.html",
    "#zasady": "podejscie.html#zasady",
    "#principles-title": "podejscie.html#zasady",
    "#title-podejscie": "podejscie.html",
    "#title-kat": "utrzymanie-kata.html",
    "#title-wyjscie": "wyjscie-spod-ognia.html",
    "#title-galeon": "slup-kontra-galeon.html"
  };
  function openChapter() {
    const section = location.hash.replace(/-(legenda|czas)$/, "");
    const page = chapters[section];
    if (page) location.replace("./lekcje/" + page);
  }
  openChapter();
  window.addEventListener("hashchange", openChapter);
})();
