# Barber SHOP Piła — notatki dla Replit

Replit służy **wyłącznie jako środowisko robocze i testowe**. Produkcja działa na własnym serwerze
w Dockerze (`barber-lojalnosc/docker-compose.yml`). Nie publikuj (Deploy) aplikacji z Replit jako produkcji.

- Aplikacja: `barber-lojalnosc/` (Node.js 22, wbudowany `node:sqlite`, bez zależności npm).
- Uruchomienie: przycisk **Run** (komenda w `.replit`). Port 3000.
- Wymagane sekrety (Replit → Secrets): `ADMIN_PASSWORD` (min. 10 znaków), `SESSION_SECRET` (min. 40 znaków).
- `SMS_PROVIDER=console`: kod SMS wraca w odpowiedzi API (`demoCode`) i pokazuje się w aplikacji.
- Testy: `cd barber-lojalnosc && SMS_PROVIDER=console node --test test/*.test.js`.
- Zasady pracy agentów: `AGENTS.md`. Opis projektu: `PROJECT_CONTEXT.md`. Zadania: `TASKS.md`.
