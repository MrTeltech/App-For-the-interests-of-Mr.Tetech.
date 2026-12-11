# TASKS.md — bieżące zadania

Format: `- [ ] [ID] Opis — właściciel: <agent|infra|Łukasz> — gałąź: <nazwa> — status`
Statusy: `do zrobienia`, `w toku`, `do przeglądu`, `zrobione`, `zablokowane`.
Przed rozpoczęciem zadania wpisz swój identyfikator agenta, aby uniknąć dublowania pracy.

## Do zrobienia

- [ ] [T-002] GitHub Actions: uruchamianie testów `barber-lojalnosc` przy każdym PR — właściciel: wolne — status: do zrobienia
- [ ] [T-003] Procedura zmiany domyślnego PIN-u barbera (dokumentacja dla właściciela) — właściciel: wolne — status: do zrobienia
- [ ] [T-004] Dokumentacja kopii zapasowych SQLite dla serwera — właściciel: infra — status: do zrobienia
- [ ] [T-005] Przygotowanie konfiguracji SMSAPI (bez tokenu w repo, tylko instrukcja) — właściciel: wolne — status: do zrobienia
- [ ] [T-006] Szkic regulaminu i polityki prywatności (RODO) do akceptacji właściciela — właściciel: wolne — status: do zrobienia
- [ ] [T-007] Rozszerzenie testów (wygasanie pieczątek, eksport CSV, PIN barbera) — właściciel: wolne — status: do zrobienia

## W toku

_(brak)_

## Zrobione

- [x] [T-001] Wspólne pliki współpracy agentów (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`) — właściciel: claude — gałąź: `claude/barber-shop-multi-agent-setup-vy62sb` — status: do przeglądu przez właściciela

## Pytania do właściciela

1. Czy zostajemy przy Replit Autoscale? Dane SQLite mogą tam zostać utracone przy restarcie. Alternatywy: Replit VM/Reserved, własny serwer (Docker).
2. Czy usunąć nieużywany szablon Replit (`lib/`, `artifacts/mockup-sandbox`, pliki React w `artifacts/barber-shop/src`)? Uwaga: `artifacts/barber-shop` jest potrzebny do publikacji na Replit.
3. Czy włączyć ochronę gałęzi `main` (scalanie tylko przez PR zatwierdzony przez właściciela)?

## Notatki przekazania

- **2026-12-11 [claude]:** Repozytorium sprawdzone. Aplikacja w `barber-lojalnosc/`, 5/5 testów przechodzi (Node 22).
  Nie znaleziono sekretów ani danych klientów w plikach i historii Git (stary ZIP w historii zawiera tylko `.env.example`).
  Logika biznesowa nie była zmieniana.
