# ROADMAP.md — plan rozwoju

Priorytety ustala właściciel projektu (Łukasz Bogdanowicz). Agenci mogą proponować zmiany przez `TASKS.md` → „Pytania do właściciela”.

## Etap 0 — Organizacja współpracy (w toku)
- [x] Wspólne pliki: `AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`.
- [x] Decyzja: praca przez Pull Requesty; ochronę `main` włącza właściciel w ustawieniach GitHub.
- [ ] Ochrona gałęzi `main` włączona w GitHub (właściciel).
- [ ] Automatyczne testy w GitHub Actions przy każdym PR.

## Etap 1 — Gotowość produkcyjna (bez zmian logiki biznesowej)
- [x] Decyzja o hostingu: produkcja na własnym serwerze (Docker), Replit tylko roboczo/testowo.
- [ ] Uruchomienie serwera produkcyjnego z `docker-compose.yml` — infrastruktura.
- [ ] Kopie zapasowe bazy (codzienne, zaszyfrowane, poza serwerem) — infrastruktura.
- [ ] Prawdziwe SMS przez SMSAPI.pl (`SMS_PROVIDER=smsapi`).
- [ ] Regulamin programu i polityka prywatności (RODO) + linki w formularzu rejestracji.
- [ ] Zmiana domyślnego PIN-u barbera po wdrożeniu (procedura).
- [ ] Domena (np. `klub.<domena>.pl`) i plakat z kodem QR w salonie.

## Etap 2 — Porządki techniczne
- [x] Usunięcie nieużywanego szablonu monorepo Replit (`artifacts/`, `lib/`, `scripts/`, pliki pnpm).
- [ ] Rozszerzenie testów (ekrany barbera/admina, wygasanie pieczątek, eksport CSV).
- [ ] Ujednolicenie dokumentacji (`CONTEXT.md`, `barber-lojalnosc/README.md`).

## Etap 3 — Nowe funkcje (wymagają zgody właściciela)
1. Kod QR klienta + skanowanie w trybie barbera.
2. Powiadomienia push (Web Push + VAPID).
3. SMS do nieaktywnych klientów (tylko ze zgodą marketingową).
4. Migracja z SQLite na PostgreSQL przy dużej liczbie klientów.
