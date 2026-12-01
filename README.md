# Ster i burta

Polski atlas decyzji na slupie w Sea of Thieves. Dziesięć samodzielnych lekcji w czterech działach prowadzi od pierwszych zapasów do spotkania z galeonem. Każda lekcja ma własny adres.

## Podgląd lokalny

Otwórz `index.html` w przeglądarce lub uruchom `python3 -m http.server 8000` w katalogu projektu i wejdź na `http://localhost:8000`. Strona używa statycznego HTML, CSS i JavaScriptu bez instalacji zależności.

## Wdrożenie

- **GitHub Pages**. W ustawieniach repozytorium wybierz **Pages → Deploy from a branch**, gałąź zawierającą pliki strony i katalog **/(root)**. Plik `.nojekyll` wyłącza przetwarzanie przez Jekyll. [Dokumentacja GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Cloudflare Pages**. Połącz repozytorium z projektem Pages, wybierz **Framework preset: None**, pozostaw **Build command** puste i ustaw **Build output directory** na `.`. [Dokumentacja Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)

Pliki strony to `index.html` oraz katalogi `lekcje/` i `assets/`. Wszystkie odwołania do zasobów są względne, więc strona działa również pod ścieżką repozytorium w GitHub Pages.

Rozgrywka w ćwiczeniach jest uproszczona. Okładka przedstawia slup pod cynobrowym żaglem przy tropikalnej wyspie. Oryginalną ilustrację do atlasu wygenerowano we wbudowanym ImageGen.

<details>
<summary>Polecenie użyte do wygenerowania okładki</summary>

Use case: illustration-story. Produce an original wide, landscape illustrated front cover painting for a Polish pirate sailing field guide. A lively, warmly sunlit tropical sea adventure rendered as a midcentury adventure travel poster in boldly blocked gouache, gestural angular planes, and sparse carved woodcut/letterpress hatch marks. A single imaginatively designed small wooden single-masted pirate sloop with a beautifully billowing coral-vermilion square mainsail and smaller cream jib rides a turquoise wave at a slight diagonal toward the viewer and to the left, its bow, mast, sail and hull all clearly readable with characteristic ship rigging and sea spray. Distinct sweeping silhouettes, large confident brush shapes, sunlit sea-foam, expressive angular cream clouds, teal and deep petrol shadows, a distant jagged island with a few palm silhouettes towards the left. Concentrate the iconic full ship at x=66–72 percent of the picture, with comfortable breathing space above and below, the entire ship within the middle 75 percent of the image height. The left should still make a beautiful painted seascape. Broad horizontal composition about 3:2, printed illustration to the edges. Warm, spirited, graphic, a sense of motion; rich coral and luminous Caribbean teal contrast. Build an entirely original world with no specific existing game assets, characters, emblems or logos. No lettering, numbers, labels, borders, paper surround, type, or watermark. No text will be overlaid. The image is for the right half of a light parchment web book cover and a full width mobile illustration.

</details>
