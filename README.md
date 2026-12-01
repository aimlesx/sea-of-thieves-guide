# Ster i burta

Polski atlas decyzji na slupie w Sea of Thieves. Dziesięć samodzielnych lekcji w czterech działach prowadzi od pierwszych zapasów do spotkania z galeonem. Każda lekcja ma własny adres.

## Podgląd lokalny

Otwórz `index.html` w przeglądarce lub uruchom `python3 -m http.server 8000` w katalogu projektu i wejdź na `http://localhost:8000`. Strona używa statycznego HTML, CSS i JavaScriptu bez instalacji zależności.

## Wdrożenie

- **GitHub Pages**. W ustawieniach repozytorium wybierz **Pages → Deploy from a branch**, gałąź zawierającą pliki strony i katalog **/(root)**. Plik `.nojekyll` wyłącza przetwarzanie przez Jekyll. [Dokumentacja GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Cloudflare Pages**. Połącz repozytorium z projektem Pages, wybierz **Framework preset: None**, pozostaw **Build command** puste i ustaw **Build output directory** na `.`. [Dokumentacja Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)

Pliki strony to `index.html` oraz katalogi `lekcje/` i `assets/`. Wszystkie odwołania do zasobów są względne, więc strona działa również pod ścieżką repozytorium w GitHub Pages.

Rozgrywka w ćwiczeniach jest uproszczona. Okładkę `assets/sloop-at-dusk.webp` z jednym cynobrowym żaglem rejowym wygenerowano i skorygowano we wbudowanym ImageGen.

<details>
<summary>Pierwotna ilustracja i korekty okładki</summary>

Use case: illustration-story. Produce an original wide, landscape illustrated front cover painting for a Polish pirate sailing field guide. A lively, warmly sunlit tropical sea adventure rendered as a midcentury adventure travel poster in boldly blocked gouache, gestural angular planes, and sparse carved woodcut/letterpress hatch marks. A single imaginatively designed small wooden single-masted pirate sloop with a beautifully billowing coral-vermilion square mainsail and smaller cream jib rides a turquoise wave at a slight diagonal toward the viewer and to the left, its bow, mast, sail and hull all clearly readable with characteristic ship rigging and sea spray. Distinct sweeping silhouettes, large confident brush shapes, sunlit sea-foam, expressive angular cream clouds, teal and deep petrol shadows, a distant jagged island with a few palm silhouettes towards the left. Concentrate the iconic full ship at x=66–72 percent of the picture, with comfortable breathing space above and below, the entire ship within the middle 75 percent of the image height. The left should still make a beautiful painted seascape. Broad horizontal composition about 3:2, printed illustration to the edges. Warm, spirited, graphic, a sense of motion; rich coral and luminous Caribbean teal contrast. Build an entirely original world with no specific existing game assets, characters, emblems or logos. No lettering, numbers, labels, borders, paper surround, type, or watermark. No text will be overlaid. The image is for the right half of a light parchment web book cover and a full width mobile illustration.

Korekty ilustracji wykonano kolejno poniższymi poleceniami.

> Precise object edit of the provided original fan-guide painting. Keep the landscape 3:2 cover, the same composition, lush island, rough sunny teal sea, coral-red single square mainsail, small single mast and painterly gouache mark-making. Remove the pale triangular jib completely and repaint the sea/sky behind it, leaving only thin rigging between the bowsprit and mast. Make the stern a modest raised open helm deck with a low aft canvas awning instead of a tall little house. Show just one small broadside cannon on the visible rail near midships. Keep the boat and the lighting recognizable as the same original painting. No lettering, game textures or logos.

> Correct only the placement of the single visible cannon in this original finished landscape painting. The cannon is mistakenly projecting through a square gunport near the waterline. Restore uninterrupted solid wooden hull planking in that area. Instead place ONE short black cast-iron cannon on a compact wooden carriage ON TOP OF the exposed weather deck at midships, pointing sideways towards the viewer over the top of the low open rail. Sunlight on the upper surface of the barrel. The whole visible cannon should be above the upper edge of the hull and be modest in scale. Keep exactly the same composition, dimensions, coral square sail, open foredeck, stern, island, rough sea, sunlight and gouache brushwork. No added text or emblems.

</details>

<details>
<summary>Ilustracja beczek z zapasami</summary>

Tło lekcji `assets/lessons/port-stations.webp` wygenerowano we wbudowanym ImageGen. Przedmioty, dłoń pirata i animację dodano w kodzie ćwiczenia. Skrócony zapis polecenia do ilustracji poniżej.

> An original wide, full-bleed triptych with three equal-width panels and no text. On a small single-masted Caribbean sloop, show a food barrel under a lantern below deck, a wood barrel by the foot of the stairs, and stacked dark red cannonball barrels with no fuses on the port side of the main deck, with the sea beyond the rail. Center each supply barrel in its own panel. Hand-painted gouache, broad faceted brushstrokes, warm timber and blue-green shadows. No characters or hands.

</details>
