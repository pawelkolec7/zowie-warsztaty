# Mock Bank API (Node.js) - e-bankowość dla dziecka

Testowy serwer API (Express, dane w pliku JSON, przeżywają restart) pod agenta Zowie.
Odwzorowuje proces "uruchomienie bankowości elektronicznej dla dziecka" (rodzic = przedstawiciel ustawowy, dziecko 7-12 lat).
Dane są fikcyjne, brak autoryzacji (opcjonalnie `BANK_API_KEY` -> nagłówek `X-API-Key`).

## Uruchomienie
Wymagania: Node.js 18 lub nowszy.
```
cd zowie-warsztaty\mockedAPI
npm install
node server.js
```
Serwer słucha na porcie 8000 (zmienna `PORT`). Swagger: http://localhost:8000/docs, spec: `/openapi.json`. Pozostałe zmienne: `DATA_FILE`, `RATE_LIMIT` (domyślnie 120/min, 0 = brak), `ENABLE_DOCS`, `BANK_API_KEY`.

Dane: przy pierwszym starcie serwer tworzy `data\db.json` z danymi startowymi. Folder `data/` nie jest w repo (`.gitignore`), więc każdy ma własną bazę. Stary plik danych (inna wersja schematu) jest zapisywany jako `db.json.vN.bak` i zastępowany nowymi danymi. Klienci dodani w późniejszej wersji (np. C908) są dopisywani do istniejącej bazy przy starcie.

Reset danych: usuń `data\db.json` i uruchom serwer ponownie.

## Udostępnienie na zewnątrz (ngrok)
```
ngrok http 8000
```
Nagłówek `ngrok-skip-browser-warning: 1` pomija stronę ostrzeżenia ngrok. Adres tunelu trzeba wpisać w funkcjach Zowie (`backendUrl` w wersjach albo `DEFAULT_BASE_URL` w `kidsapp-functions/functions/*/index.ts`). Po testach zamknij tunel - API nie ma autoryzacji.

## Klienci (id = CIF)
| CIF | Rola | Scenariusz |
|---|---|---|
| C001 | rodzic | wszystko ok; dzieci CH001 Zuzanna 13, CH002 Michał 10, CH003 Lena 7 (bez rachunku) |
| C002 | rodzic (premium) | dowód wygasły -> ID Update; dzieci CH004 Kacper 17, CH005 Julia 14, CH006 Antoni 9 (UBE już aktywne) |
| C003 | rodzic | PESEL zastrzeżony; dzieci CH007 Oliwia 16, CH008 Franciszek 12 (dowód wygasły), CH009 Maja 6 |
| C004 | rodzic | ankieta nieaktualna, bez dzieci |
| C005 (premium), C006 | rodzice | wszystko ok, bez dzieci |
| C908 | rodzic (Marta Testowa) | scenariusz TC20 (KidsApp); dziecko CH010 Ola, 10 lat, z otwartym rachunkiem J010, e-mail rodzica `rodzic.mock@example.com` (bez `fail`/`unknown`/`slow` w części lokalnej, więc regulacje są wysyłane normalnie) |

PIN/PESEL4: C001 1234/4821, C002 4321/7710, C003 0000/1099, C004 1111/3345, C005 2222/5567, C006 3333/9012, C908 5555/9081.

## Przebieg procesu
1. `GET /customers/{cif}/children` - lista dzieci (id, age, account_ids; puste account_ids = brak rachunku).
2. `GET /customers/{cif}/ebanking-eligibility` -> `outcome`: `ok`, `id_update_required` (-> `POST /customers/{cif}/id-update`), `pesel_restricted` (komunikat w `message`), `survey_required` (-> `POST /customers/{cif}/survey`).
3. `GET /children/{id}/ebanking-eligibility?guardian_id=` -> `ok`, `not_legal_guardian`, `age_out_of_range`, `account_not_open` (-> `POST /children/{id}/accounts`), `no_id_document` (odmowa), `id_document_outdated` (-> `POST /children/{id}/id-update`), `survey_required` (-> `POST /children/{id}/survey`), `ube_already_active` (+ `other_eligible_children`).
4. `POST /ebanking-applications` (telefon i e-mail dziecka, e-mail rodzica, rachunek, `daily_transfer_limit` 50-100) - wysyła regulacje (próba 1).
5. `GET /ebanking-applications/{id}/regulations` - do 20 sprawdzeń (`in_progress` | `sent` | `failed`). Zachowanie zależy od adresu rodzica: zawiera `fail` -> failed; `unknown`/`slow` -> wiecznie in_progress; inny -> sent od 3. sprawdzenia.
6. Po `failed`: `POST .../regulations/resend` (opcjonalnie poprawiony e-mail). Max 2 próby, potem `regulations_failed_final` i 409 `MAX_ATTEMPTS_REACHED`. Stan `unknown`: `POST .../regulations/confirm {received}`.
7. `POST /ebanking-applications/{id}/complete` - otwiera UBE dziecka, zwraca `child_login`, wysyła e-mail z umową i SMS (podgląd `GET /admin/outbox`).
8. `GET/PUT /children/{id}/limits` - po aktywacji rodzic może zmienić tylko limity BLIK (do 100 zł).

## Narzędzia testowe
`PATCH /admin/customers/{id}` (id_document, pesel_restricted, survey_up_to_date), `PATCH /admin/children/{id}` (id_document none|valid|expired, survey_up_to_date, ube, birth_date, account), `GET /admin/outbox`.

## Pozostałe
Konta, karty, przelewy, UBE dorosłych (`/customers/{cif}/ube[/enable|/disable]`), `/auth/verify`. Przelewy z konta dziecka tylko do opiekuna, z limitami. Błędy: `{"detail":{"code","message"}}`.
