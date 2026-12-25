# Wynik testów — etap 1

Porównanie wcześniejszej wersji 7 i modułowej wersji z warstwą ustawień. Przeglądarka Microsoft Edge, testy headless. Pliki źródłowe testów zawierają wyłącznie lokalnie tworzoną grafikę oraz techniczny plik WAV z ciszą.

| Obszar | Wynik |
| --- | --- |
| Kompilacja wszystkich trzech HTML | PASS |
| Bazowy render | Identyczny hash b0f4ca4c |
| Render RGB i efekty | Identyczny hash 716f06dc |
| Gradient | Identyczny hash 14f8ad23 |
| Tekst TXT | Identyczny hash cc5ddb2d |
| Import grafiki | Identyczny hash e8f23041 |
| Galaktyka (ta sama faza) | Identyczny hash b8b100f9 |
| PNG/TXT | Oba eksporty niepuste |
| Trim i ręczne punkty Speed Ramp | Identyczny zakres, punkty i szacowany czas |
| FPS | Opcje 24, 30, 60, 120 zachowane |
| PL/EN, FAQ, tryb galaktyki | PASS |
| Import filmu WebM i przewijanie | PASS |
| MP4 H.264 + audio oraz WebM VP9 + audio | PASS, 1280×720, oba strumienie audio/wideo |
| API ustawień | 61 pól, transakcja 12 zmian, przywrócenie ustawień i renderu |
| Nieprawidłowe i nieaktualne propozycje, odrzucenie | PASS |
| Zmiany przez API w czasie nagrywania | Odrzucone |

FAQ i osobna animacja Milky Way po rozdzieleniu wspólnych źródeł są bajtowo identyczne z poprzednimi wersjami. Główny plik przed dodaniem adaptera również zbudowano bajtowo identycznie.

Wyniki nagrań w czasie rzeczywistym mają drobne różnice czasu i wielkości pliku. Test nie jest benchmarkiem obciążenia GPU ani gwarancją uzyskania 120 FPS. Warstwa ustawień nie jest wywoływana w pętli renderowania, a kod renderowania i nagrywania jest zachowany. Nie przeprowadzono testów każdej możliwej kombinacji czcionki, przeglądarki, kodeka i efektu.


Pomiar 30 rozgrzanych klatek HD (1280×720, 95 kolumn) w ostatnim przebiegu, headless Edge z wyłączonym GPU:

| | Poprzednia wersja | Etap 1 |
| --- | ---: | ---: |
| Mediana renderu | 12,5 ms | 12,0 ms |
| 90. percentyl | 13,2 ms | 13,0 ms |

W tej próbce nie zaobserwowano pogorszenia czasu renderowania. Wynik może się różnić w zwykłym oknie przeglądarki i przy innych parametrach.
