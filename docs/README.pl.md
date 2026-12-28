# ASCII Studio — etap 1 ASCII Copilot

## Uruchomienie

Otwórz **dist/ASCII-Studio-Cosmos.html** w Edge lub Chrome. Jest to nadal samodzielny plik offline z dotychczasowym interfejsem i wszystkimi funkcjami. Nie wymaga Node.js ani serwera do używania.

## Rozwój i budowanie

Do budowania ze źródeł potrzebny jest Node.js. Projekt nie ma zależności npm.

```powershell
node scripts/build.cjs
node scripts/build.cjs --check
node tests/regression.cjs
```

Skrypt tworzy trzy pliki HTML w katalogu `dist/`. Tryb `--check` jedynie sprawdza zgodność z bieżącymi źródłami. Testy wykorzystują oddzielny profil Edge w katalogu tymczasowym i lokalny serwer HTTP. Nie używają rzeczywistego profilu użytkownika ani nie wysyłają materiałów wideo do internetu. Zmienna środowiskowa `ASCII_BROWSER` pozwala wskazać inny plik wykonywalny kompatybilnej przeglądarki.

## Organizacja

- `src/studio/` – szablon i CSS aplikacji oraz logiczne części silnika (renderowanie, wejściowe multimedia, montaż, audio, nagrywanie, interfejs, tłumaczenia).
- `src/studio/order.json` – jawna kolejność łączenia części JavaScript.
- `src/shared/guide.html` – wspólny poradnik PL/EN używany w aplikacji i oddzielnym FAQ.
- `src/shared/galaxy-art.js` – wspólny kod szczegółowej galaktyki.
- `src/faq/` i `src/wallpaper/` – szablony, styl i logika niezależnych stron.
- `tests/fixtures/studio-v7.html` – niezmieniony punkt odniesienia do testów regresji.
- `tests/browser-cases.js` i `tests/regression.cjs` – powtarzalne testy porównawcze w przeglądarce.

Części JavaScript są łączone w jeden klasyczny skrypt. Jest to celowe, ponieważ edytor ma działać także przez file://, bez pobierania modułów z zewnętrznego serwera. Istniejące funkcje i kolejność ich inicjalizacji zostały zachowane. CSS zachowuje wcześniejszą kaskadę. Zmiany należy wykonywać w src i ponownie uruchamiać build, zamiast edytować gotowe HTML.

## Warstwa ustawień Copilota

`src/studio/settings-bridge.js` udostępnia lokalny interfejs `window.ASCIIStudioSettings` w wersji 1.

| Metoda | Cel |
| --- | --- |
| schema() | Lista dozwolonych 62 parametrów, ich typów, zakresów i dostępnych opcji |
| snapshot() | Aktualne ustawienia oraz ograniczony kontekst źródła, czasu i audio |
| propose(patch) | Walidacja kandydata i wyliczenie różnicy przed/po bez zmiany edytora |
| apply(id) | Zastosowanie zaakceptowanej propozycji, zwrócenie transakcji przed/po |
| discard(id) | Odrzucenie przygotowanej propozycji |

Przykład dla przyszłego panelu (wywołanie apply wyłącznie po świadomym zatwierdzeniu przez użytkownika):

```js
const settings = window.ASCIIStudioSettings;
const proposal = settings.propose({
  mode: "gradient",
  color0: "#447aff",
  color1: "#c07aff",
  color2: "#ff9fb9",
  bloom: 55
});
// Panel pokazuje proposal.changes, a użytkownik podejmuje decyzję.
// Po zatwierdzeniu:
const transaction = settings.apply(proposal.id);
// Cofnięcie można zaproponować na podstawie transaction.before.
```

Tryby koloru mają stabilne identyfikatory: original, mono, phosphor, amber, rgb, gradient. Opcje innych pól wyboru są pobierane z aktualnego edytora. Ręczne speed rampy używają speedPoints jako listy obiektów `{x,y}`, gdzie x jest pozycją 0–1 w obrębie fragmentu, a y prędkością 0,25–4×. Punkty muszą być uporządkowane i mieć punkty skrajne 0 oraz 1.

Warstwa odrzuca nieznane klucze, błędne typy i zakresy, nieprawidłowe punkty, nieaktualne propozycje, zmiany po przełączeniu źródła lub ścieżki audio oraz operacje podczas nagrywania i przeciągania osi czasu. Wymaga nowej propozycji po zmianach dokonanych ręcznie. Nie wysyła mediów ani nazw plików do sieci. Nie wykonuje kodu modelu, nie importuje plików, nie inicjuje nagrywania. Obecny interfejs edytora działa niezależnie od nowej warstwy.

## Granice etapu 1

Nie wdrożono jeszcze modelu AI, backendu, panelu kropli, generowania obrazów i modyfikacji obrazów. Nie ma jeszcze wizualnego podglądu propozycji AI ani trwałej historii. Mechanizm propozycji i zwracane migawki przed/po stanowią fundament tych funkcji.

W kolejnym etapie planowany jest zwijany panel płynnej kropli z animacją w obie strony i obsługą języków PL/EN. Integracja obrazów AI oraz zewnętrznych usług nastąpi po przygotowaniu bezpiecznego połączenia i świadomego zatwierdzania przesyłanych danych.


## Etap 2 — lokalny panel Copilot

- Oryginalny animowany launcher z organiczną kroplą i świetlnymi refleksami, płynne rozszerzanie oraz zamykanie panelu, fala przy otwieraniu.
- Panel PL/EN z dostępnością klawiaturową, obsługą ograniczonego ruchu i responsywnym układem. Rozmowa jest przechowywana wyłącznie w pamięci bieżącej karty.
- Lokalna pomoc wyszukuje odpowiedzi w istniejącym FAQ, pokazuje bieżący stan edytora przez ASCIIStudioSettings i umożliwia import własnego obrazu przez dotychczasową ścieżkę importu.
- Moduły: src/studio/copilot.html, src/studio/copilot.css, src/studio/copilot-panel.js. Build nadal tworzy samodzielny HTML bez instalowania pakietów lub zależności sieciowych.
- Panel nie wykonuje zmian parametrów. Nie podłączono modelu, API ani generatora obrazów. Zmiany zatwierdzane przez użytkownika, historia operacji AI i porównanie obrazu przed/po są kolejnymi etapami; fundament z etapu 1 pozostaje dostępny.
- Test: node tests/regression.cjs — porównanie z wersją bazową, testy panelu oraz blokady podczas eksportu.

## Wersja internetowa

Skrypt generuje również `web/` z osobnymi plikami CSS i JS. W GitHub Settings → Pages wybierz GitHub Actions. Lokalnie: `python -m http.server 8000 --directory web`.

### Własny bitrate eksportu

W zaawansowanych ustawieniach montażu wybierz 6, 12 (domyślnie), 24, 40, 80 Mb/s lub wpisz własną wartość od 1 do 100 Mb/s (również ułamkową). Jest to docelowy bitrate wideo; kodek lub przeglądarka mogą go ograniczyć.

### Optymalizacja podglądu

Silnik podglądu: Auto / Worker (domyślny), WebGL 2 (Beta), Canvas 2D. Worker nie kolejkowuje wielu klatek i odrzuca nieaktualne wyniki. Czcionki importowane lub zarejestrowane przez dokument oraz eksport korzystają z referencyjnego Canvas 2D. WebGL 2 jest opcjonalny; przy braku wsparcia nastąpi powrót do bezpiecznego silnika. Nie obniżamy automatycznie rozdzielczości ani liczby kolumn. Faktyczne FPS zależą od sprzętu i efektów.

## Pobieranie filmu

Wybierz zakres Od i Do w zakładce Montaż. Kliknij **Pobierz film**, wybierz format, np. **MP4 · H.264** albo **WebM · VP9**, i kliknij **Pobierz**. Studio renderuje fragment klatka po klatce z wybranym FPS, speed rampą i opcjonalną ścieżką audio. Czas pracy zależy od sprzętu i ustawień. To przeglądarka decyduje o dostępności kodeków WebCodecs.

## ASCII ze słów

Wpisz słowa lub frazę w polu **Kontekst** obok pola **Znaki**. Studio powtarza słowa w podanej kolejności, nadaje literom kolory z obrazu i pozostawia ciemne obszary puste. Układ jest wspólny dla podglądu i eksportu. Wyczyść Kontekst, aby wrócić do zestawu znaków.
