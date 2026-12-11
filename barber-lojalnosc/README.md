# Program lojalnościowy barber shopu (PWA)

Aplikacja webowa do zainstalowania na telefonie z kodu QR, bez App Store i Google Play.
Klient zbiera pieczątki, odbiera nagrody i poleca znajomych. Rezerwacje zostają w Booksy:
przycisk „Umów wizytę” prowadzi do **linku profilu bez prowizji Boost**.

**Zero zależności:** Node.js 22 + wbudowany SQLite (`node:sqlite`). Bez `npm install`.
Cała baza to jeden plik `data/barber.db`.

## Ekrany

| Adres | Dla kogo | Co robi |
| --- | --- | --- |
| `/` | klient | logowanie kodem SMS, karta pieczątek, nagrody, kod klienta, polecanie znajomych |
| `/barber` | barber (tablet przy kasie lub telefon) | logowanie PIN-em, wyszukanie klienta po kodzie lub końcówce numeru, pieczątka, realizacja nagrody |
| `/admin` | właściciel | statystyki, lista klientów, eksport CSV, barberzy i PIN-y, zasady programu |

## Zasady programu (zmieniane w `/admin` → Ustawienia)

- Co **X** wizyt nagroda (domyślnie 10, „Strzyżenie gratis”). Po nagrodzie licznik liczy od nowa.
- **Polecenia:** nowy klient wpisuje kod polecającego przy rejestracji (albo wchodzi z linku `/?ref=KOD`).
  Po jego **pierwszej wizycie z pieczątką** obie osoby dostają nagrodę za polecenie.
- Maks. **1 pieczątka dziennie** na klienta. Każda pieczątka zapisuje, który barber ją dodał.
- Pieczątki wygasają po X miesiącach bez wizyty (domyślnie 12, `0` = bez limitu).

## Szybki start (lokalnie)

```bash
cp .env.example .env          # uzupełnij SESSION_SECRET i ADMIN_PASSWORD
npm test                      # testy całego przepływu
set -a; . ./.env; set +a; npm run dev
# http://localhost:3000        – klient (kod SMS pojawi się w konsoli)
# http://localhost:3000/admin  – dodaj barberów i ustaw link do Booksy
# http://localhost:3000/barber – tryb barbera
```

## Wdrożenie na własnym serwerze (Docker)

```bash
cp .env.example .env    # SESSION_SECRET: openssl rand -hex 32
docker compose up -d --build
```

Aplikacja słucha tylko na `127.0.0.1:3000`. Na zewnątrz wystawiacie ją przez reverse proxy
(Caddy, nginx + Let's Encrypt) albo **Cloudflare Tunnel**, który nie wymaga otwierania portów
i nie ujawnia domowego IP.

**HTTPS jest obowiązkowy:** bez niego telefon nie zainstaluje aplikacji, a service worker nie zadziała.

## Do zrobienia przed startem

- [ ] **Backup:** codzienna kopia `data/barber.db` poza domem, zaszyfrowana. Bezpieczna kopia działającej bazy:
      `sqlite3 data/barber.db ".backup /backup/barber-$(date +%F).db"`
- [ ] **SMS:** konto w SMSAPI.pl, w `.env` ustawić `SMS_PROVIDER=smsapi` i `SMSAPI_TOKEN`.
      Kod wysyłki jest w `src/sms.js`; parametry warto porównać z aktualną dokumentacją SMSAPI.
- [ ] **RODO:** regulamin programu i polityka prywatności (dodać do nich link przy checkboksie rejestracji
      w `public/index.html`). Zgoda marketingowa jest osobna i zapisywana w bazie.
- [ ] Osobny kontener lub maszyna wirtualna dla aplikacji, oddzielnie od serwerów gier.
- [ ] Domena, np. `klub.twojbarber.pl`, oraz plakat z kodem QR do niej w salonie.

## Pomysły na kolejne etapy

1. **Kod QR klienta** zamiast przepisywania kodu, np. biblioteki `qrcode` (generowanie)
   i `html5-qrcode` (skanowanie w trybie barbera).
2. **Powiadomienia push** (Web Push + VAPID): „nagroda czeka”, „dawno Cię nie było”.
   Na iPhonie działają tylko po dodaniu aplikacji do ekranu głównego.
3. Wysyłka SMS do nieaktywnych klientów z panelu (tylko do osób ze zgodą marketingową).
4. Gdy klientów będzie bardzo dużo: przejście z SQLite na PostgreSQL (zapytania są w standardowym SQL).

## Struktura

```
src/server.js    API + serwowanie plików
src/loyalty.js   logika: pieczątki, nagrody, polecenia
src/db.js        schemat bazy i ustawienia domyślne
src/auth.js      tokeny sesji, PIN-y, kody
src/sms.js       wysyłka SMS (console / SMSAPI)
public/          ekrany: index.html (klient), barber.html, admin.html, PWA (manifest, sw.js)
test/            testy (node --test)
```
