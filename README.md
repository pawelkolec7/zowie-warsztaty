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
6. Rodzic uzupełnia dane (patrz „Dane zbierane we wniosku”):
   - numer telefonu dziecka,
   - adres e-mail dziecka,
   - adres e-mail rodzica.
7. Rodzic wybiera numer rachunku dziecka.
   - System informuje, że korzystanie z usług bankowości elektronicznej jest **bezpłatne**, a wybrany rachunek będzie służył do pobierania opłat za **dodatkowe usługi**.
8. System przedstawia rodzicowi dzienne limity (patrz „Limity dzienne”). Rodzic może ustawić tylko dzienny limit przelewów w aplikacji Erste Mobile, w przedziale 50–100 zł.
9. System uruchamia usługi bankowości elektronicznej dla wybranego rachunku dziecka.
10. System wysyła:
    - **SMS z hasłem do pierwszego logowania** na numer telefonu dziecka,
    - na adres e-mail rodzica: **regulacje związane z wnioskiem**, **umowę o otwarcie usług bankowości elektronicznej dla dziecka** oraz **numer login dziecka**.
11. System przekazuje rodzicowi komunikat końcowy (patrz „Komunikat końcowy dla rodzica”).

## Limity dzienne

| Limit | Wartość | Czy rodzic może zmienić | Komunikat dla klienta |
|---|---|---|---|
| Przelewy z dodatkową autoryzacją | 100 zł | Nie | Tego limitu nie można zmienić. |
| Przelewy bez dodatkowej autoryzacji | 50 zł | Nie | Tego limitu nie można zmienić. |
| Przelewy w aplikacji Erste Mobile | 50 zł (domyślnie) | Tak, we wniosku, w przedziale 50–100 zł | Już teraz możesz podwyższyć ten limit maksymalnie do 100 zł. |
| Wypłaty BLIK | 50 zł | Tak, po otwarciu usług, maksymalnie do 100 zł | Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług. |
| Zakupy BLIK | 50 zł | Tak, po otwarciu usług, maksymalnie do 100 zł | Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług. |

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
| Adres e-mail rodzica | Rodzic | Wysyłka regulacji związanych z wnioskiem, umowy o otwarcie usług bankowości elektronicznej dla dziecka i numeru login dziecka |
| Numer rachunku dziecka | Rodzic (wybór z rachunków dziecka) | Rachunek, do którego podpinamy usługi; z niego pobierane są opłaty za dodatkowe usługi |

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

## Otwarte pytania

Brak otwartych pytań.

kolec test

test-mariusz
