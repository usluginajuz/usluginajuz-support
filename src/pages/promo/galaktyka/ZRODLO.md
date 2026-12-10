# Źródło zdjęcia galaktyki (public/promo/m31/m31-duzy.webp, m31-maly.webp)

**Obraz:** „Andromeda” (PIA15416) — galaktyka Andromedy (M31) w ultrafiolecie, teleskop GALEX (Galaxy Evolution Explorer), opublikowany 16.05.2012.

- Strona źródłowa: https://science.nasa.gov/photojournal/andromeda/ (dawny adres https://photojournal.jpl.nasa.gov/catalog/PIA15416 przekierowuje tutaj)
- Plik pobrany: https://images-assets.nasa.gov/image/PIA15416/PIA15416~orig.jpg (9400 × 7000 px), wpis w NASA Image and Video Library: https://images.nasa.gov/details/PIA15416
- Linijka „Credit” ze strony źródłowej (i z metadanych pliku, pole XMP:Credit), dosłownie:

  > Credits: NASA/JPL-Caltech

- Opis ze strony: „This view is two-color composite, where blue represents far-ultraviolet light, and orange is near-ultraviolet light.”

## Warunki użycia (przepisane ze stron NASA / JPL)

JPL Image Use Policy — https://www.jpl.nasa.gov/jpl-image-use-policy :

> Unless otherwise noted, images and video on JPL public web sites […] may be used for any purpose without prior permission, subject to the special cases noted below.

> […] no image may be used to explicitly or implicitly suggest endorsement by NASA, JPL or Caltech […] endorsement of any product or service by Caltech, JPL or NASA must not be claimed or implied.

> Unless otherwise noted in the caption information for an image, the credit line should be "Courtesy NASA/JPL-Caltech."

NASA Images and Media Usage Guidelines — https://www.nasa.gov/nasa-brand-center/images-and-media/ (sekcja „Commercial use”):

> If the NASA material is to be used for commercial purposes, including advertisements, it must not explicitly or implicitly convey NASA's endorsement of commercial goods or services.

> NASA content […] generally are not subject to copyright in the United States. […] NASA should be acknowledged as the source of the material.

Wniosek dla strony: użycie w reklamie wolno, pod warunkiem że (1) gdzieś na stronie jest podpis „Zdjęcie galaktyki: Courtesy NASA/JPL-Caltech” (np. w stopce), (2) nic nie sugeruje, że NASA, JPL albo Caltech polecają Timelly. Obraz nie przedstawia ludzi.

## Co zrobiono z obrazem

1. Wycięty fragment 7440 × 4700 px wokół jądra (jądro dokładnie w środku kadru), zmniejszony do 2000 px (komputer) i 960 px (telefon).
2. Z barw zostawiony głównie kanał dalekiego UV (niebieski minus część pomarańczowego bliskiego UV), żeby zgasić żółte gwiazdy pierwszego planu; zapis w odcieniach szarości.
3. Usunięta jedna jasna gwiazda pierwszego planu (nie część galaktyki) na lewo od jądra, bo w powiększeniu wyglądała jak rozmazana plama.
4. Przebarwienie na kolory marki i wtopienie krawędzi robi galaktyka.js w przeglądarce (tablica barw + maska eliptyczna).

Komenda (ffmpeg + cwebp), z katalogu z pobranym oryginałem:

```
MIX="colorchannelmixer=rr=-0.35:rg=0.2:rb=1.1:gr=-0.35:gg=0.2:gb=1.1:br=-0.35:bg=0.2:bb=1.1,format=gray,lut=y='clip((val-14)*255/241,0,255)'"
ffmpeg -i PIA15416-orig.jpg -vf "crop=7440:4700:970:1140,scale=2000:-2:flags=area,$MIX,delogo=x=609:y=278:w=120:h=120" duzy.png
ffmpeg -i PIA15416-orig.jpg -vf "crop=7440:4700:970:1140,scale=960:-2:flags=area,$MIX,delogo=x=292:y=134:w=58:h=58" maly.png
cwebp -q 72 -m 6 duzy.png -o m31-duzy.webp
cwebp -q 70 -m 6 maly.png -o m31-maly.webp
```
