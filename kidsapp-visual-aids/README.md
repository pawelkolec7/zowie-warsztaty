# KidsApp: ekrany visual aid

Frontend wniosku o bankowość elektroniczną dla dziecka. Każdy ekran to statyczna strona HTML, którą Zowie pokazuje w rozmowie jako [custom visual aid](https://docs.zowie.ai/docs/build-a-custom-visual-aid).

Podgląd wszystkich ekranów z przykładowymi danymi: otwórz `index.html`.

## Ekrany

| Ekran | Plik | Dane (`?data=`) | Wiadomość wysyłana do rozmowy |
|---|---|---|---|
| 1. Wybór dziecka | `choose-child.html` | `{ children: [{ childId, firstName, lastName, age, hasAccount, accountIds, status? }] }` | `Wybieram dziecko: Zosia Kowalska (CIF CH002)` |
| 2. Dane kontaktowe | `contact-data.html` | `{ childFirstName?, childPhone?, childEmail?, guardianEmail?, error?: { field, message } }` | `Telefon dziecka: 600123456` / `E-mail dziecka: …` / `Mój e-mail: …` |
| 3. Wybór rachunku | `choose-account.html` | `{ accountIds: ["J002"] }` albo `{ accounts: [{ id, label }] }` | `Wybieram rachunek: J002` |
| 4. Limity dzienne | `limits.html` | `{ mobileLimit? }` | `Limit przelewów w Erste Mobile: 70 zł` |
| 5. Regulacje | `regulations.html` | `{ email, status: "in_progress" \| "sent" \| "failed" \| "unknown", isFinal? }` | przy `unknown`: `Potwierdzam, że otrzymałem regulacje.` / `Nie otrzymałem regulacji.`; przy `failed`: `…wyślij regulacje ponownie.` / `Chcę poprawić adres e-mail.` |
| 6. Sukces | `success.html` | `{ childFirstName? }` | brak |

Dane pasują do wyników funkcji w `kidsapp-functions`:

- `children` to `outputs.children` z `getChildrenForEbanking`; pole `status` można uzupełnić wynikiem `checkChildEligibility`.
- `error` to `outputs` z wyniku `invalid_data` funkcji `submitEbankingApplication`.
- `status` i `isFinal` to wynik `waitForRegulations`.

Wiadomość z ekranu trafia do rozmowy jako wiadomość klienta (`visualAidSendMessage`). Z niej agent bierze wartości do kolejnych funkcji, np. `childPhone`, `accountId` i `dailyTransferLimit` dla `submitEbankingApplication`.

## Walidacja

`contact-data.html` sprawdza dane tak jak README w głównym katalogu (sekcja „Walidacja danych”):

- telefon: same cyfry, 9 cyfr, numer komórkowy (zaczyna się od 4–8); spacje i myślniki są usuwane,
- e-mail: `nazwa@domena.końcówka`, jedna małpa, bez spacji.

## Pokazanie ekranu w procesie (Script Block)

```js
const BASE = "https://<adres-hostingu>/kidsapp-visual-aids";
const data = { children: outputs.children };
ui.showVisualAid(`${BASE}/choose-child.html?data=${encodeURIComponent(JSON.stringify(data))}`);
```

## Hosting

Zowie ładuje ekrany z publicznego adresu HTTPS. Katalog nie wymaga budowania, więc wystarczy dowolny statyczny hosting, np. GitHub Pages, Netlify albo serwer za ngrok.

Lokalnie:

```bash
npx serve kidsapp-visual-aids
```

## Wspólne pliki

- `assets/visual-aid.js`: odczyt `?data=` i `surface`, zgłaszanie wysokości (`visualAidResize`), wysyłanie wiadomości, zamykanie w Hello.
- `assets/style.css`: wspólny wygląd ekranów.
