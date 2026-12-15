# Zowie warsztaty: bankowość elektroniczna dla dziecka

Aplikacja, w której rodzic aktywuje usługi bankowości elektronicznej dla swojego dziecka.

## Cel

Rodzic uruchamia bankowość elektroniczną dla rachunku bankowego dziecka.

## Aktorzy

- **Rodzic**: klient banku z własnym CIF, będący **przedstawicielem ustawowym** dziecka. Tylko on może uruchomić usługę.
- **Dziecko**: klient banku w wieku **7–12 lat**, z własnym CIF i otwartym rachunkiem dla dziecka.

## Wymagania wobec rodzica

1. **Ważny dowód osobisty.** Jeśli dowód jest nieważny, przekierowujemy do procesu **ID Update**.
2. **PESEL nie jest zastrzeżony.** Jeśli jest zastrzeżony, rodzic nie może otworzyć usług dla dziecka i dostaje komunikat (patrz „Komunikat: zastrzeżony PESEL”).
3. **Aktualna ankieta rodzica.** Jeśli ankieta nie jest aktualna, przekierowujemy rodzica do **procesu wypełnienia ankiety**, a potem z powrotem do wniosku.
4. **Jest przedstawicielem ustawowym dziecka.** CIF rodzica jest powiązany z CIF dziecka relacją typu „przedstawiciel ustawowy”.

## Wymagania wobec dziecka

1. **Wiek 7–12 lat.**
2. **Otwarty rachunek dla dziecka.** Dziecko ma CIF i rachunek, do którego podpinamy usługi bankowości elektronicznej. Jeśli rachunek nie jest otwarty, przekierowujemy rodzica do **procesu otwarcia rachunku dla dziecka**, a po otwarciu rachunku rodzic wraca do wniosku.
3. **Dziecko ma dowód tożsamości, aktualny w banku.** Jeśli dziecko nie ma dowodu tożsamości, nie możemy otworzyć usług bankowości elektronicznej. Jeśli dowód jest nieaktualny, przekierowujemy rodzica do **procesu aktualizacji dowodu osobistego dziecka**, a po aktualizacji rodzic wraca do wniosku.
4. **Wypełniona obowiązkowa ankieta dziecka.** Ankietę wypełnia rodzic. Jeśli ankieta nie jest aktualna, przekierowujemy rodzica do **procesu wypełnienia ankiety**, a potem z powrotem do wniosku.
5. **Nie ma jeszcze aktywnej bankowości elektronicznej.**

## Proces

1. Rodzic rozpoczyna proces uruchomienia bankowości elektronicznej dla dziecka.
2. System weryfikuje rodzica:
   - **Dowód osobisty.** Jeśli jest nieważny, rodzic zostaje przekierowany do procesu **ID Update**. Po pozytywnym wyniku ID Update wraca do procesu i kontynuuje od kolejnej weryfikacji.
   - **PESEL.** Jeśli jest zastrzeżony, system pokazuje komunikat (patrz „Komunikat: zastrzeżony PESEL”) i proces się kończy.
   - **Ankieta rodzica.** Jeśli nie jest aktualna, rodzic zostaje przekierowany do procesu wypełnienia ankiety, a po jej wypełnieniu wraca do wniosku.
3. System pobiera listę CIF-ów dzieci powiązanych z CIF rodzica relacją „przedstawiciel ustawowy”.
   - Jeśli nie ma żadnego dziecka z rachunkiem, system proponuje przejście do procesu otwarcia rachunku dla dziecka. Po otwarciu rachunku rodzic wraca do wniosku.
4. Rodzic wybiera dziecko.
5. System weryfikuje dziecko:
   - **Wiek.** Jeśli jest poza przedziałem 7–12 lat, nie można uruchomić usługi.
   - **Rachunek dla dziecka.** Jeśli nie jest otwarty, rodzic zostaje przekierowany do procesu otwarcia rachunku dla dziecka, a po otwarciu rachunku wraca do wniosku.
   - **Dowód tożsamości dziecka.** System pyta, czy dziecko ma dowód tożsamości.
     - Jeśli **nie ma**, system informuje rodzica, że bez dowodu tożsamości nie można otworzyć usług bankowości elektronicznej.
     - Jeśli ma, ale dowód jest **nieaktualny**, rodzic zostaje przekierowany do procesu aktualizacji dowodu osobistego dziecka, a po aktualizacji wraca do wniosku.
   - **Ankieta dziecka.** Jeśli nie jest aktualna, rodzic zostaje przekierowany do procesu wypełnienia ankiety, a po jej wypełnieniu wraca do wniosku.
   - **Bankowość elektroniczna.** Jeśli dziecko już ją ma, system informuje rodzica, że usługi dla tego dziecka są już otwarte. Następnie sprawdza, czy rodzic ma inne dzieci w wieku 7–12 lat bez otwartych usług, i proponuje uruchomienie usług dla nich.
6. Rodzic uzupełnia dane (patrz „Dane zbierane we wniosku”). System na bieżąco sprawdza ich poprawność (patrz „Walidacja danych”):
   - numer telefonu dziecka,
   - adres e-mail dziecka,
   - adres e-mail rodzica.
7. Rodzic wybiera numer rachunku dziecka.
   - System informuje, że korzystanie z usług bankowości elektronicznej jest **bezpłatne**, a wybrany rachunek będzie służył do pobierania opłat za **dodatkowe usługi**.
8. System przedstawia rodzicowi dzienne limity (patrz „Limity dzienne”). Rodzic może ustawić tylko dzienny limit przelewów w aplikacji Erste Mobile, w przedziale 50–100 zł.
9. Rodzic przechodzi na następną stronę. W tym samym czasie system wysyła **regulacje związane z wnioskiem** na adres e-mail rodzica podany w kroku 6 i sprawdza status doręczenia (patrz „Wysyłka regulacji i weryfikacja doręczenia”).
10. System wysyła na adres e-mail rodzica **umowę o otwarcie usług bankowości elektronicznej dla dziecka** wraz z **numerem login dziecka** i informuje rodzica, że umowa została wysłana.
11. System otwiera usługi bankowości elektronicznej dla wybranego rachunku dziecka.
12. System pokazuje rodzicowi **ekran sukcesu** (patrz „Ekran sukcesu”) i przekazuje komunikat końcowy (patrz „Komunikat końcowy dla rodzica”).
13. System wysyła **SMS z hasłem do pierwszego logowania** na numer telefonu dziecka.

## Wysyłka regulacji i weryfikacja doręczenia

### Sprawdzanie statusu

System wysyłki zwraca jeden z trzech statusów: **sent**, **in progress** albo **failed**. Po każdej wysyłce system sprawdza status **do 20 razy, co 1 sekundę**:

- **sent**: uznajemy, że rodzic otrzymał regulacje. Proces przechodzi dalej (krok 10).
- **failed** (w dowolnym momencie): system przerywa sprawdzanie, regulacje nie dotarły.
- wciąż **in progress** po 20 sprawdzeniach (w naszym procesie nazywamy to stanem **unknown**): system informuje rodzica, że w tej chwili nie może sprawdzić, czy regulacje dotarły, a bez tej pewności nie może otworzyć usług bankowości elektronicznej. Następnie prosi rodzica o potwierdzenie, czy regulacje dotarły.
  - Jeśli rodzic **potwierdzi**, że otrzymał regulacje, proces przechodzi dalej (krok 10).
  - Jeśli rodzic **nie potwierdzi**, traktujemy to jako nieudaną wysyłkę (patrz „Gdy regulacje nie dotarły”).

### Gdy regulacje nie dotarły

Wysyłkę uznajemy za nieudaną i informujemy o tym rodzica:

- **od razu**, gdy w trakcie sprawdzania przyjdzie status **failed**,
- **dopiero po 20 sprawdzeniach**, gdy status wciąż jest **in progress**, a rodzic nie potwierdzi, że otrzymał regulacje.

Dopóki status jest **in progress** i nie minęło 20 sprawdzeń, system nie informuje rodzica o nieudanej wysyłce.

1. **Pierwsza wysyłka nieudana:** system pokazuje komunikat, że regulacje nie dotarły na adres e-mail rodzica. Rodzic wraca do poprzedniego kroku, a system razem z nim ponownie sprawdza adres e-mail.
   - Jeśli adres się **zgadza**, system wysyła regulacje ponownie na ten sam adres.
   - Jeśli adres był **błędny**, rodzic go poprawia, a system wysyła regulacje na nowy adres.
2. **Druga wysyłka nieudana:** system informuje rodzica, że nie jest w stanie zweryfikować, czy otrzymał regulacje, i prosi, żeby wrócił za jakiś czas. Proces się kończy.

## Limity dzienne

| Limit | Wartość | Czy rodzic może zmienić | Komunikat dla klienta |
|---|---|---|---|
| Przelewy z dodatkową autoryzacją | 100 zł | Nie | Tego limitu nie można zmienić. |
| Przelewy bez dodatkowej autoryzacji | 50 zł | Nie | Tego limitu nie można zmienić. |
| Przelewy w aplikacji Erste Mobile | 50 zł (domyślnie) | Tak, we wniosku, w przedziale 50–100 zł | Już teraz możesz podwyższyć ten limit maksymalnie do 100 zł. |
| Wypłaty BLIK | 50 zł | Tak, po otwarciu usług, maksymalnie do 100 zł | Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług. |
| Zakupy BLIK | 50 zł | Tak, po otwarciu usług, maksymalnie do 100 zł | Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług. |

## Ekran sukcesu

> **Wniosek został zakończony.** Jeśli wszystko będzie w porządku, otworzymy usługi Erste Online dla dziecka.
>
> **Co dalej?**
> - Umowę znajdziesz w wiadomości e-mail lub w bankowości internetowej i aplikacji mobilnej.
> - Na numer telefonu dziecka prześlemy hasło, którym pierwszy raz zaloguje się do aplikacji lub bankowości internetowej.
> - Możesz zmienić limity BLIK do 100 zł, gdy otworzymy usługi dla dziecka.

## Komunikat końcowy dla rodzica

Po otwarciu usług Erste Online dla dziecka informujemy rodzica, że:

- powinien powiedzieć dziecku, że może przelewać pieniądze i płacić tylko za drobne, codzienne zakupy,
- powinien nauczyć dziecko, jak bezpiecznie korzystać z bankowości internetowej i aplikacji mobilnej,
- więcej informacji znajdzie w **regulaminie Erste Online dla dzieci w wieku 7–12 lat**.

## Komunikat: zastrzeżony PESEL

> Masz zastrzeżony PESEL, nie możemy otworzyć usług Erste Online dla dziecka.
>
> **Co możesz zrobić?**
> 1. Cofnij zastrzeżenie na stronie internetowej mobywatel.gov.pl, w aplikacji mObywatel lub w urzędzie gminy.
> 2. Wróć do nas i złóż wniosek ponownie.

## Dane zbierane we wniosku

| Dane | Kto podaje | Do czego służą |
|---|---|---|
| Numer telefonu dziecka | Rodzic | Wysyłka hasła do pierwszego logowania do bankowości elektronicznej |
| Adres e-mail dziecka | Rodzic | Wysyłka instrukcji, gdy dziecko zapomni hasła do logowania |
| Adres e-mail rodzica | Rodzic | Wysyłka regulacji związanych z wnioskiem (przed uruchomieniem usług, z weryfikacją doręczenia), a po uruchomieniu: umowy o otwarcie usług bankowości elektronicznej dla dziecka i numeru login dziecka |
| Numer rachunku dziecka | Rodzic (wybór z rachunków dziecka) | Rachunek, do którego podpinamy usługi; z niego pobierane są opłaty za dodatkowe usługi |

## Walidacja danych

Poprawność sprawdzamy w trakcie wpisywania danych przez rodzica. Jeśli dane są niepoprawne, rodzic nie może przejść dalej i widzi informację, co poprawić.

### Adres e-mail (dziecka i rodzica)

- ma budowę `nazwa@domena.końcówka`, np. `jan.kowalski@poczta.pl`,
- zawiera dokładnie jeden znak `@`,
- ma niepusty pierwszy człon przed `@`,
- ma domenę z co najmniej jedną kropką i końcówką (np. `.pl`, `.com`, `.eu`) z co najmniej 2 liter,
- nie zawiera spacji.

### Numer telefonu dziecka

Wymaganie: numer składa się **wyłącznie z cyfr**.

Powtarzające się cyfry są dozwolone (np. `888` w numerze jest poprawne).

Proponowane dodatkowe wymagania (do potwierdzenia):

- ma **dokładnie 9 cyfr** (polski numer bez prefiksu kraju),
- jest **numerem komórkowym**, bo wysyłamy na niego SMS z hasłem: zaczyna się od cyfry 4, 5, 6, 7 lub 8,
- spacje i myślniki wpisane przez rodzica (np. `600 123 456`, `600-123-456`) usuwamy przed sprawdzeniem, zamiast odrzucać numer.

## Reguły biznesowe

| Kogo dotyczy | Reguła | Skutek, gdy nie jest spełniona |
|---|---|---|
| Rodzic | Usługę uruchamia wyłącznie rodzic | Odmowa |
| Rodzic | Ważny dowód osobisty | Przekierowanie do procesu ID Update; po pozytywnym wyniku powrót do wniosku |
| Rodzic | PESEL nie jest zastrzeżony | Odmowa z komunikatem, jak cofnąć zastrzeżenie |
| Rodzic | Aktualna ankieta rodzica | Przekierowanie do procesu wypełnienia ankiety; potem powrót do wniosku |
| Rodzic | Jest przedstawicielem ustawowym dziecka (relacja CIF) | Odmowa |
| Dziecko | Wiek 7–12 lat | Odmowa |
| Dziecko | Otwarty rachunek dla dziecka | Przekierowanie do procesu otwarcia rachunku dla dziecka; potem powrót do wniosku |
| Dziecko | Ma dowód tożsamości | Odmowa: informacja, że bez dowodu tożsamości nie można otworzyć usług |
| Dziecko | Dowód tożsamości aktualny w banku | Przekierowanie do procesu aktualizacji dowodu osobistego dziecka; potem powrót do wniosku |
| Dziecko | Aktualna obowiązkowa ankieta (wypełnia rodzic) | Przekierowanie do procesu wypełnienia ankiety; potem powrót do wniosku |
| Dziecko | Nie ma jeszcze bankowości elektronicznej | Informacja, że usługi są już otwarte, i propozycja otwarcia usług dla innych dzieci 7–12 lat bez usług |
| Rodzic | Regulacje dotarły na adres e-mail rodzica (status sent albo potwierdzenie rodzica po 20 sprawdzeniach ze statusem in progress) | Weryfikacja lub poprawa adresu i ponowna wysyłka; po drugiej nieudanej wysyłce prośba o powrót za jakiś czas |

## Otwarte pytania

- **Walidacja numeru telefonu**: czy przyjmujemy proponowane dodatkowe wymagania (9 cyfr, numer komórkowy, usuwanie spacji i myślników)? Czy dopuszczamy numery zagraniczne z prefiksem kraju?

kolec test

test-mariusz
