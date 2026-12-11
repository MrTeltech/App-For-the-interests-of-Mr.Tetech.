# AGENTS.md — zasady współpracy agentów AI

Ten plik obowiązuje **wszystkich** agentów AI pracujących na repozytorium: Claude, ChatGPT i Gemini.
Agenci są równorzędnymi partnerami technicznymi. Przeczytaj ten plik przed rozpoczęciem pracy.

## Role

| Osoba / agent | Rola |
| --- | --- |
| **Łukasz Bogdanowicz** | Właściciel i kierownik projektu. Podejmuje decyzje produktowe, zatwierdza zmiany i scalanie do `main`. |
| Synowie właściciela | Wyłącznie infrastruktura serwerowa (serwer, Docker, reverse proxy, kopie zapasowe, domena). Nie zmieniają kodu aplikacji. |
| Claude, ChatGPT, Gemini | Równorzędni agenci techniczni: kod, testy, dokumentacja, przeglądy. |

## Zanim zaczniesz

1. Przeczytaj: `AGENTS.md` → `PROJECT_CONTEXT.md` → `TASKS.md` → `ROADMAP.md` → ostatnie wpisy w `CHANGELOG.md`.
2. Pobierz aktualny stan: `git fetch origin`.
3. Wybierz zadanie z `TASKS.md` i oznacz je jako „w toku” ze swoim identyfikatorem (np. `[claude]`).

## Gałęzie Git

- **Nie pracuj bezpośrednio na `main`.** `main` = wersja zatwierdzona przez właściciela.
- Każde zadanie na osobnej gałęzi z prefiksem agenta:
  - `claude/<krotki-opis>`
  - `chatgpt/<krotki-opis>`
  - `gemini/<krotki-opis>`
  - (infrastruktura) `infra/<krotki-opis>`
- Gałąź twórz od aktualnego `main`. Jedno zadanie = jedna gałąź.
- Nie przepisuj historii (`push --force`, `rebase`) na gałęziach innych agentów.
- Scalanie do `main` tylko przez Pull Request zatwierdzony przez właściciela.

## Commity

- Krótkie, opisowe wiadomości po polsku lub angielsku, np. `docs: dodaj ROADMAP.md`, `fix(barber): ...`.
- Prefiksy: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `infra`.
- W treści commita podaj, który agent wprowadził zmianę.

## Dokumentowanie zmian (obowiązkowe)

Po każdej zakończonej pracy agent:

1. Dopisuje wpis do `CHANGELOG.md` w sekcji `[Unreleased]` (co, dlaczego, kto, gałąź).
2. Aktualizuje status zadania w `TASKS.md` (`[x]` + nazwa gałęzi/PR).
3. Jeśli zmienił architekturę, konfigurację lub zasady — aktualizuje `PROJECT_CONTEXT.md`.
4. Zostawia notatkę przekazania w `TASKS.md` → „Notatki przekazania”, jeśli praca jest niedokończona.

Cel: każdy kolejny agent musi móc kontynuować pracę **bez dostępu do Twojej rozmowy**.

## Zasady bezpieczeństwa (bezwzględne)

- **Nigdy** nie umieszczaj w repozytorium: haseł, kluczy API, tokenów (np. `SMSAPI_TOKEN`), `SESSION_SECRET`, `ADMIN_PASSWORD`, plików `.env`.
- **Nigdy** nie umieszczaj danych klientów: numerów telefonów, imion, plików bazy (`*.db`, `data/`), eksportów CSV.
- Przykładowe wartości tylko w `.env.example` (puste) i w testach (wartości fikcyjne).
- Jeśli znajdziesz sekret w repozytorium lub historii — zgłoś to właścicielowi, nie próbuj sam przepisywać historii.

## Zasady dotyczące kodu

- **Zachowaj istniejący kod aplikacji** w `barber-lojalnosc/`. Nie usuwaj go ani nie przenoś bez zgody właściciela.
- **Logika biznesowa jest zamrożona** do odwołania (zasada 9+1, pieczątki, nagrody, polecenia, wygasanie, limity).
  Zmiany w `src/loyalty.js` i regułach w `src/db.js` wymagają wyraźnej zgody właściciela.
- Aplikacja nie ma zależności npm — nie dodawaj ich bez uzasadnienia i zgody.
- Przed wysłaniem zmian uruchom testy:
  ```bash
  cd barber-lojalnosc && SMS_PROVIDER=console node --test test/*.test.js
  ```
- Replit to wyłącznie środowisko robocze/testowe; `.replit` uruchamia `barber-lojalnosc/src/server.js`. Nie zmieniaj go bez potrzeby.
- Produkcja: własny serwer, Docker (`barber-lojalnosc/docker-compose.yml`). Nie konfiguruj publikacji z Replit jako produkcji.

## Konflikty i wątpliwości

- Jeśli dwa agenty pracują nad tym samym plikiem — ten, kto zaczął później, czeka lub dzieli zadanie (zapis w `TASKS.md`).
- Decyzje produktowe i wątpliwości → pytanie do właściciela (Łukasz Bogdanowicz), zapisane w `TASKS.md` → „Pytania do właściciela”.
