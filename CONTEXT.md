# Kontekst projektu: Barber SHOP Piła

Program lojalnościowy (PWA) dla salonu Barber SHOP Piła. Klient instaluje aplikację z kodu QR, bez App Store i Google Play.

- **Technologia:** Node.js 22 z wbudowanym SQLite (`node:sqlite`). Brak zależności npm. Kod aplikacji jest w `barber-lojalnosc/`.
- **Baza danych:** jeden plik SQLite (`data/barber.db`). Nie trafia do repozytorium. Kopię zapasową trzeba robić osobno.
- **Docker:** `barber-lojalnosc/Dockerfile` i `docker-compose.yml`. Baza jest montowana jako wolumen `./data:/data`.
- **Zasada 9+1:** klient zbiera 9 pieczątek, a 10. wizyta to „Strzyżenie gratis”. Maksymalnie 1 pieczątka dziennie.
- **Booksy przez link:** aplikacja nie obsługuje rezerwacji. Przycisk „Umów wizytę” otwiera link do profilu salonu w Booksy (ustawiany w `/admin`).
- **Ekrany:** `/` dla klienta, `/barber` dla barbera (logowanie PIN-em), `/admin` dla właściciela.
- **Sekrety:** `ADMIN_PASSWORD` (min. 10 znaków) i `SESSION_SECRET` (min. 40 znaków) są ustawiane w zmiennych środowiskowych, nigdy w repozytorium.
- **Testy:** `cd barber-lojalnosc && SMS_PROVIDER=console node --test test/*.test.js`.
