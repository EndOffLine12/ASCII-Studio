# Wyniki etapu 2 — 25.12.2026

Środowisko: Microsoft Edge (Chromium, headless), Windows. Test porównawczy z zachowaną wersją v7.

| Obszar | Wynik |
| --- | --- |
| Domyślna klatka, RGB, gradient, import obrazu, galaktyka | Identyczne hashe PNG |
| Eksport TXT, PNG | Identyczny hash TXT; poprawne oba pliki |
| Speed Ramp i przycinanie | Identyczna krzywa, zakres i wynik obliczeń |
| FPS | 24/30/60/120 nadal dostępne |
| Eksport H.264 | Wygenerowany MP4, 1280 × 720, audio i video |
| Eksport VP9 | Wygenerowany WebM, 1280 × 720, audio i video |
| Import filmu i przewijanie, FAQ, PL/EN | PASS |
| Most ustawień (61 pól), walidacja i cofnięcie | PASS |
| Otwarcie, zamknięcie, Escape, fokus, utrzymanie rozmowy, czyszczenie | PASS |
| Stan edytora, wyszukiwanie FAQ, odpowiedź przy braku modelu | PASS, bez zmiany ustawień |
| Zakładki, język, import obrazu i ukrywanie na FAQ/galaktyce/nagrywaniu | PASS |

Mediana renderowania klatki w pojedynczej próbie: v7 12,4 ms; etap 2 12,6 ms; P90 15,8 ms oraz 14,3 ms. Nie stanowi to pełnego benchmarku GPU ani testu stabilności długiego eksportu lub 120 FPS. Eksport sprawdzono na krótkiej próbce z ciszą WAV.

Wizualnie sprawdzono panel zwinięty i otwarty na desktopie oraz układ 375 × 780 px. Skorygowano margines panelu dla wąskiego widoku z klasycznym paskiem przewijania. Nie testowano na fizycznym iPhonie.

Brak modelu AI to świadoma granica etapu. Tryb lokalny oraz import obrazów działają bez API; generowanie obrazów, sterowanie edytorem przez model i historia operacji oczekują kolejnych etapów.
