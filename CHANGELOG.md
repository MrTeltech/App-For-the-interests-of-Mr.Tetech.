# Changelog

Wszystkie istotne zmiany w projekcie. Format: [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/).

## [Unreleased]

### Usunięte
- Nieużywany szablon monorepo Replit: `artifacts/` (barber-shop, mockup-sandbox), `lib/`, `scripts/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig*.json`, `.replitignore`. Decyzja właściciela. — [claude], gałąź `claude/barber-shop-multi-agent-setup-vy62sb`

### Zmienione
- `.replit`: przycisk Run uruchamia bezpośrednio `barber-lojalnosc/src/server.js` (port 3000); usunięto konfigurację publikacji Autoscale — Replit tylko jako środowisko robocze/testowe. — [claude]
- `.gitignore` uproszczony do potrzeb aplikacji (dodano też `*.csv` — eksporty klientów). — [claude]
- `replit.md`, `.agents/memory/`: opis nowego sposobu uruchamiania. — [claude]
- `PROJECT_CONTEXT.md`, `TASKS.md`, `ROADMAP.md`, `AGENTS.md`: decyzje właściciela (produkcja w Dockerze na własnym serwerze, usunięcie szablonu, praca przez PR). — [claude]
- `AGENTS.md`, `.agents/memory/`, `replit.md`: przeredagowane na neutralny, opisowy język (bez trybu rozkazującego i sformułowań typu „bezwzględne”, „nigdy”). Treść zasad bez zmian. Powód: podejrzenie, że zewnętrzne narzędzia AI (Gemini, import z GitHub) traktują takie pliki jako próbę prompt injection. — [claude]
- Bez zmian w kodzie aplikacji `barber-lojalnosc/` i logice biznesowej.

### Dodane
- `AGENTS.md` — zasady współpracy agentów AI (Claude, ChatGPT, Gemini): role, gałęzie, commity, dokumentowanie, bezpieczeństwo. — [claude], gałąź `claude/barber-shop-multi-agent-setup-vy62sb`
- `PROJECT_CONTEXT.md` — pełny opis projektu, struktury repozytorium, konfiguracji i ryzyk. — [claude]
- `ROADMAP.md` — plan rozwoju w etapach. — [claude]
- `TASKS.md` — lista zadań, pytania do właściciela, notatki przekazania. — [claude]

### Uwagi
- Bez zmian w kodzie aplikacji i logice biznesowej.

## [0.1.1] - 2026-12-11

### Dodane
- Domyślne ustawienia salonu: nazwa „Barber SHOP Piła”, 9 pieczątek, 10. wizyta „Strzyżenie gratis”.
- Domyślny barber „Jhon” (PIN 1234), tworzony przy pustej tabeli barberów.
- Tryb demo SMS (`SMS_PROVIDER=console`): API zwraca `demoCode`, a aplikacja pokazuje go w komunikacie przez 15 sekund.
- Konfiguracja uruchomienia i publikacji na Replit (Autoscale).
- `CONTEXT.md` z krótkim opisem projektu.

### Zmienione
- `SESSION_SECRET` musi mieć co najmniej 40 znaków.
- `.gitignore` blokuje `.env`, `data/`, `*.db`, `*.db-wal`, `*.db-shm`.

## [0.1.0]

### Dodane
- Pierwsza wersja programu lojalnościowego (PWA): karta klienta, tryb barbera, panel właściciela, polecenia, eksport CSV.
