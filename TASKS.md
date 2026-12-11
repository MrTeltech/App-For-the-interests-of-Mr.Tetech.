# TASKS.md — bieżące zadania

Format: `- [ ] [ID] Opis — właściciel: <agent|infra|Łukasz> — gałąź: <nazwa> — status`
Statusy: `do zrobienia`, `w toku`, `do przeglądu`, `zrobione`, `zablokowane`.
Przed rozpoczęciem zadania wpisz swój identyfikator agenta, aby uniknąć dublowania pracy.

## Do zrobienia

- [ ] [T-002] GitHub Actions: uruchamianie testów `barber-lojalnosc` przy każdym PR — właściciel: wolne — status: do zrobienia
- [ ] [T-003] Procedura zmiany domyślnego PIN-u barbera (dokumentacja dla właściciela) — właściciel: wolne — status: do zrobienia
- [ ] [T-004] Dokumentacja kopii zapasowych SQLite dla serwera — właściciel: infra — status: do zrobienia
- [ ] [T-009] Uruchomienie produkcji na własnym serwerze (`barber-lojalnosc/docker-compose.yml`, reverse proxy/Cloudflare Tunnel, HTTPS, domena) — właściciel: infra — status: do zrobienia
- [ ] [T-010] Włączenie ochrony gałęzi `main` w ustawieniach GitHub — właściciel: Łukasz — status: do zrobienia
- [ ] [T-005] Przygotowanie konfiguracji SMSAPI (bez tokenu w repo, tylko instrukcja) — właściciel: wolne — status: do zrobienia
- [ ] [T-006] Szkic regulaminu i polityki prywatności (RODO) do akceptacji właściciela — właściciel: wolne — status: do zrobienia
- [ ] [T-007] Rozszerzenie testów (wygasanie pieczątek, eksport CSV, PIN barbera) — właściciel: wolne — status: do zrobienia

## W toku

_(brak)_

## Zrobione

- [x] [T-001] Wspólne pliki współpracy agentów (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`) — właściciel: claude — gałąź: `claude/barber-shop-multi-agent-setup-vy62sb` — gałąź scalona w PR #1 — status: zrobione

- [x] [T-008] Usunięcie szablonu monorepo Replit (`artifacts/`, `lib/`, `scripts/`, pliki pnpm/TS), uproszczenie `.replit` (bez publikacji, Run → `barber-lojalnosc/src/server.js`) — właściciel: claude — gałąź: `claude/barber-shop-multi-agent-setup-vy62sb` — status: do przeglądu przez właściciela

- [ ] [T-011] Gemini odmawia odpowiedzi o kodzie po imporcie repozytorium z GitHub. Sprawdzić po scaleniu PR #2 (mniejsze repo, neutralny `AGENTS.md`). Jeśli dalej występuje, test z repozytorium bez kropki na końcu nazwy — właściciel: Łukasz + gemini — status: do sprawdzenia

## Decyzje właściciela

- **2026-12-11:** Replit Autoscale **nie** na produkcję. Replit = środowisko robocze/testowe. Produkcja z SQLite na własnym serwerze w Dockerze (`barber-lojalnosc/docker-compose.yml`).
- **2026-12-11:** Nieużywany szablon Replit — usunąć w całości; aplikacja ma nadal działać w Replit.
- **2026-12-11:** Ochrona `main` — tak, praca przez Pull Requesty (ochronę włącza właściciel).

## Pytania do właściciela

_(brak otwartych pytań)_

## Notatki przekazania

- **2026-12-11 [claude]:** Repozytorium sprawdzone. Aplikacja w `barber-lojalnosc/`, 5/5 testów przechodzi (Node 22).
  Nie znaleziono sekretów ani danych klientów w plikach i historii Git (stary ZIP w historii zawiera tylko `.env.example`).
  Logika biznesowa nie była zmieniana.
- **2026-12-11 [claude]:** Usunięto szablon Replit. `.replit` uruchamia teraz serwer bezpośrednio
  (`cd barber-lojalnosc && node src/server.js`, port 3000) i nie ma sekcji `[deployment]`.
  Sprawdzone lokalnie tą samą komendą: serwer startuje, `/`, `/barber`, `/api/public/settings` zwracają 200; testy 5/5.
  W samym Replit nie było testu — po scaleniu warto kliknąć Run i sprawdzić, czy sekrety są wstrzykiwane
  (jeśli serwer kończy się komunikatem „Ustaw ADMIN_PASSWORD”, sekrety nie trafiły do środowiska).
- **2026-12-11 [claude]:** `AGENTS.md` i `.agents/memory/` przeredagowane neutralnie (te same zasady, bez dyrektyw w trybie rozkazującym) — w ramach PR #2, zadanie T-011.
