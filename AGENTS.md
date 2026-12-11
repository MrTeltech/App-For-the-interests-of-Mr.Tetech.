# Zasady współpracy w projekcie

Opis sposobu pracy nad repozytorium Barber SHOP Piła. Dotyczy wszystkich współtwórców,
w tym asystentów AI (Claude, ChatGPT, Gemini), którzy pracują tu jako równorzędni członkowie zespołu technicznego.

## Role

| Osoba | Zakres |
| --- | --- |
| Łukasz Bogdanowicz | Właściciel i kierownik projektu. Decyzje produktowe, akceptacja Pull Requestów. |
| Synowie właściciela | Infrastruktura serwerowa: serwer, Docker, reverse proxy, kopie zapasowe, domena. |
| Asystenci AI | Kod, testy, dokumentacja, przeglądy zmian. |

## Od czego zacząć

1. `PROJECT_CONTEXT.md` — opis projektu i decyzje właściciela.
2. `TASKS.md` — bieżące zadania, decyzje, notatki przekazania.
3. `ROADMAP.md` — plan rozwoju.
4. `CHANGELOG.md` — historia zmian.

Przed rozpoczęciem zadania warto pobrać aktualny stan (`git fetch origin`) i oznaczyć zadanie
w `TASKS.md` jako „w toku” z nazwą wykonawcy, np. `[claude]`.

## Gałęzie i Pull Requesty

- Gałąź `main` zawiera wersję zaakceptowaną przez właściciela i jest chroniona.
- Każde zadanie realizujemy na osobnej gałęzi utworzonej od `main`, z prefiksem wykonawcy:
  `claude/…`, `chatgpt/…`, `gemini/…`, `infra/…`.
- Zmiany trafiają do `main` przez Pull Request zaakceptowany przez właściciela.
- Na cudzych gałęziach nie zmieniamy historii (bez `push --force` i `rebase`).

## Commity

- Krótki opis po polsku lub angielsku z prefiksem: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `infra`.
- W treści commita podajemy wykonawcę zmiany.

## Dokumentowanie zmian

Po zakończeniu pracy:

1. Wpis w `CHANGELOG.md`, sekcja `[Unreleased]`: co, dlaczego, kto, gałąź.
2. Aktualizacja statusu zadania w `TASKS.md`.
3. Aktualizacja `PROJECT_CONTEXT.md`, jeśli zmieniła się architektura lub konfiguracja.
4. Notatka przekazania w `TASKS.md`, jeśli praca nie jest skończona.

Dzięki temu kolejna osoba może kontynuować pracę na podstawie samego repozytorium.

## Dane poufne

- Repozytorium nie zawiera danych dostępowych. Hasło panelu, klucz sesji i token SMS są ustawiane
  w zmiennych środowiskowych serwera lub w Replit Secrets. Wzór zmiennych: `barber-lojalnosc/.env.example` (bez wartości).
- Repozytorium nie zawiera danych klientów: plików bazy (`*.db`, `data/`) ani eksportów CSV.
- W testach używamy wyłącznie wartości fikcyjnych.
- Problem z danymi poufnymi w repozytorium lub jego historii zgłaszamy właścicielowi.

## Kod aplikacji

- Aplikacja znajduje się w `barber-lojalnosc/` i pozostaje w tym miejscu.
- Reguły programu lojalnościowego (9+1, pieczątki, nagrody, polecenia, wygasanie, limity) zmieniamy
  tylko po decyzji właściciela. Dotyczy to `src/loyalty.js` i ustawień domyślnych w `src/db.js`.
- Aplikacja działa bez zależności npm; dodanie zależności wymaga uzasadnienia i akceptacji.
- Testy przed wysłaniem zmian:
  ```bash
  cd barber-lojalnosc && SMS_PROVIDER=console node --test test/*.test.js
  ```
- Replit służy do pracy i testów; plik `.replit` uruchamia `barber-lojalnosc/src/server.js`.
- Produkcja działa na własnym serwerze w Dockerze (`barber-lojalnosc/docker-compose.yml`).

## Pytania i konflikty

- Gdy dwie osoby pracują nad tym samym plikiem, uzgadniamy podział w `TASKS.md`.
- Pytania produktowe zapisujemy w `TASKS.md`, sekcja „Pytania do właściciela”.
