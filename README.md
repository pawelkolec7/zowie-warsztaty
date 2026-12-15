# Zowie warsztaty: bankowość elektroniczna dla dziecka

Aplikacja, w której rodzic aktywuje usługi bankowości elektronicznej dla swojego dziecka.

## Cel

Rodzic uruchamia bankowość elektroniczną dla rachunku bankowego dziecka, które już ma rachunek w banku.

## Aktorzy

- **Rodzic**: klient banku z własnym CIF, będący **przedstawicielem ustawowym** dziecka. Tylko on może uruchomić usługę.
- **Dziecko**: klient banku w wieku **7–12 lat**, ma własny CIF i rachunek.

## Warunki wstępne

1. **Dziecko ma CIF.** Posiadanie CIF oznacza, że dziecko ma założony rachunek bankowy. Do tego rachunku podpinamy usługi bankowości elektronicznej.
2. **CIF rodzica jest powiązany z CIF dziecka relacją typu „przedstawiciel ustawowy”.** Dziecko musi być widoczne pod CIF rodzica, a rodzic musi być jego przedstawicielem ustawowym.
3. **Dziecko ma od 7 do 12 lat.**
4. **Rodzic ma ważny dowód osobisty.**

## Proces

1. Rodzic rozpoczyna proces uruchomienia bankowości elektronicznej dla dziecka.
2. System weryfikuje ważność dowodu osobistego rodzica.
   - Jeśli dowód **jest nieważny**, rodzic zostaje przekierowany do procesu **ID Update**, w którym aktualizuje dane dowodu osobistego.
   - Po **pozytywnym** wyniku ID Update rodzic wraca do procesu i kontynuuje od kroku 3.
3. System pobiera listę CIF-ów dzieci powiązanych z CIF rodzica relacją „przedstawiciel ustawowy”.
   - Jeśli nie ma żadnego powiązanego dziecka, rodzic nie może kontynuować: dziecko musi najpierw mieć założony rachunek.
4. Rodzic wybiera dziecko.
5. System sprawdza, czy dziecko ma od 7 do 12 lat.
   - Jeśli wiek jest poza tym przedziałem, nie można uruchomić usługi.
6. System sprawdza, czy dziecko ma już aktywną bankowość elektroniczną.
   - Jeśli **tak**: system informuje rodzica, że usługi dla tego dziecka są już otwarte. Następnie sprawdza, czy rodzic ma inne dzieci w wieku 7–12 lat bez otwartych usług, i proponuje uruchomienie usług dla nich.
7. System uruchamia usługi bankowości elektronicznej dla rachunku dziecka.
8. Dziecko otrzymuje dane dostępowe na numer telefonu (szczegóły do ustalenia, patrz „Otwarte pytania”).

## Reguły biznesowe

| Reguła | Skutek, gdy nie jest spełniona |
|---|---|
| Usługę uruchamia wyłącznie rodzic | Odmowa |
| CIF dziecka powiązany relacją z CIF rodzica | Odmowa: brak dziecka pod CIF rodzica |
| Dziecko ma CIF, czyli rachunek bankowy | Odmowa: najpierw trzeba założyć rachunek |
| Wiek dziecka 7–12 lat | Odmowa |
| Rodzic jest przedstawicielem ustawowym dziecka | Odmowa |
| Ważny dowód osobisty rodzica | Przekierowanie do procesu ID Update; po pozytywnym wyniku powrót do procesu |
| Dziecko nie ma jeszcze bankowości elektronicznej | Informacja, że usługi są już otwarte, i propozycja otwarcia usług dla innych dzieci 7–12 lat bez usług |

## Otwarte pytania

- **Dane dostępowe dziecka**: wiadomo tylko, że trafiają na numer telefonu. Jakie to dane, na czyj numer i w jakiej formie: do uściślenia później.

kolec test
