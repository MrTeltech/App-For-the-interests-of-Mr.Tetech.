# PROJECT_CONTEXT.md — kontekst projektu Barber SHOP Piła

> Stan opisany na dzień 2026-12-11, wersja aplikacji **0.1.1**. Krótsza wersja: `CONTEXT.md`.

## Decyzje właściciela (2026-12-11)

1. **Replit tylko jako środowisko robocze/testowe.** Produkcja z bazą SQLite działa na własnym serwerze w Dockerze (`barber-lojalnosc/docker-compose.yml`).
2. **Szablon monorepo Replit usunięty** (`artifacts/`, `lib/`, `scripts/`, pliki pnpm/TypeScript). Repozytorium dotyczy tylko aplikacji `barber-lojalnosc`.
3. **Gałąź `main` chroniona**, praca wyłącznie przez Pull Requesty zatwierdzane przez właściciela.

## Cel

Program lojalnościowy (PWA) dla salonu **Barber SHOP Piła**. Klient instaluje aplikację z kodu QR
(bez App Store i Google Play), zbiera pieczątki, odbiera nagrody i poleca znajomych.
Rezerwacje pozostają w **Booksy** — aplikacja tylko linkuje do profilu salonu.

## Struktura repozytorium

| Ścieżka | Opis |
| --- | --- |
| `barber-lojalnosc/` | **Aplikacja.** Node.js 22, wbudowany `node:sqlite`, zero zależności npm. |
| `barber-lojalnosc/src/server.js` | Serwer HTTP, API, serwowanie plików statycznych |
| `barber-lojalnosc/src/loyalty.js` | Logika biznesowa: pieczątki, nagrody, polecenia (**zamrożona**) |
| `barber-lojalnosc/src/db.js` | Schemat SQLite, ustawienia domyślne, domyślny barber |
| `barber-lojalnosc/src/auth.js` | Tokeny sesji, hashowanie PIN-ów, kody |
| `barber-lojalnosc/src/sms.js` | Wysyłka SMS (`console` lub SMSAPI.pl) |
| `barber-lojalnosc/public/` | Ekrany: `index.html` (klient), `barber.html`, `admin.html`, PWA (manifest, `sw.js`) |
| `barber-lojalnosc/test/` | Testy `node --test` (5 testów) |
| `barber-lojalnosc/Dockerfile`, `docker-compose.yml` | **Wdrożenie produkcyjne** na własnym serwerze |
| `.replit`, `replit.md` | Uruchamianie w Replit (środowisko robocze/testowe) |
| `.agents/memory/` | Notatki dla agenta Replit |
| `AGENTS.md`, `PROJECT_CONTEXT.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `CONTEXT.md` | Dokumentacja wspólna agentów |

## Ekrany

- `/` — klient: logowanie kodem SMS, karta pieczątek, nagrody, kod klienta, polecenia.
- `/barber` — barber: logowanie PIN-em, wyszukanie klienta, pieczątka, realizacja nagrody.
- `/admin` — właściciel: statystyki, klienci, eksport CSV, barberzy i PIN-y, ustawienia programu.

## Reguły biznesowe (nie zmieniać bez zgody właściciela)

- Zasada **9+1**: 9 pieczątek, 10. wizyta „Strzyżenie gratis”.
- Maks. 1 pieczątka dziennie na klienta; każda pieczątka zapisuje barbera.
- Polecenia: po pierwszej wizycie poleconego obie osoby dostają nagrodę.
- Pieczątki wygasają po X miesiącach bez wizyty (domyślnie 12, `0` = bez limitu).
- Domyślny barber „Jhon” tworzony przy pustej tabeli barberów.

## Konfiguracja (zmienne środowiskowe)

| Zmienna | Opis |
| --- | --- |
| `ADMIN_PASSWORD` | Hasło do `/admin`, min. 10 znaków. **Sekret.** |
| `SESSION_SECRET` | Min. 40 znaków. **Sekret.** |
| `SMS_PROVIDER` | `console` (demo — kod zwracany jako `demoCode`) lub `smsapi` |
| `SMSAPI_TOKEN`, `SMSAPI_FROM` | Dane SMSAPI.pl. **Sekret.** |
| `PORT` | Domyślnie 3000 |

Sekrety ustawia się w środowisku (Replit Secrets, `.env` na serwerze) — nigdy w repozytorium.
Wzór: `barber-lojalnosc/.env.example`.

## Uruchamianie i testy

```bash
cd barber-lojalnosc
SMS_PROVIDER=console node --test test/*.test.js     # testy
set -a; . ./.env; set +a; npm run dev               # lokalnie, http://localhost:3000
docker compose up -d --build                        # serwer (nasłuch 127.0.0.1:3000)
```

## Środowiska

| Środowisko | Gdzie | Uwagi |
| --- | --- | --- |
| Robocze/testowe | Replit | Przycisk **Run** → `barber-lojalnosc/src/server.js`, port 3000. Sekrety w Replit → Secrets. `SMS_PROVIDER=console`. Dane testowe mogą zniknąć. **Bez publikacji produkcyjnej.** |
| Produkcja | Własny serwer, Docker | `cd barber-lojalnosc && docker compose up -d --build`. Baza w wolumenie `./data:/data`. Nasłuch `127.0.0.1:3000`, na zewnątrz przez reverse proxy lub Cloudflare Tunnel (HTTPS obowiązkowy). Odpowiadają synowie właściciela. |

## Znane ryzyka

1. Brak kopii zapasowych bazy na serwerze produkcyjnym (do przygotowania przez infrastrukturę).
2. Domyślny PIN barbera `1234` — trzeba go zmienić w `/admin` po wdrożeniu.
3. Brak regulaminu i polityki prywatności (RODO).
4. Serwer produkcyjny jeszcze nieprzygotowany (Docker, domena, HTTPS).
5. Tryb SMS `console` w produkcji pokazuje kod logowania w aplikacji — przed startem trzeba przejść na `smsapi`.
