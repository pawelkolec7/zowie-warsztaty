# Zowie warsztaty: bankowość elektroniczna dla dziecka

Aplikacja, w której rodzic aktywuje usługi bankowości elektronicznej dla swojego dziecka.

## Cel

Rodzic uruchamia bankowość elektroniczną dla rachunku bankowego dziecka, które już ma rachunek w banku.

## Aktorzy

- **Rodzic**: klient banku z własnym CIF. Tylko on może uruchomić usługę.
- **Dziecko**: klient banku w wieku **7–12 lat**, ma własny CIF i rachunek.

## Warunki wstępne

1. **Dziecko ma CIF.** Posiadanie CIF oznacza, że dziecko ma założony rachunek bankowy. Do tego rachunku podpinamy usługi bankowości elektronicznej.
2. **CIF rodzica jest powiązany relacją z CIF dziecka.** Dziecko musi być widoczne pod CIF rodzica.
3. **Dziecko ma od 7 do 12 lat.**
4. **Rodzic ma ważny dowód osobisty.**

## Proces

1. Rodzic rozpoczyna proces uruchomienia bankowości elektronicznej dla dziecka.
2. System weryfikuje ważność dowodu osobistego rodzica.
   - Jeśli dowód **jest nieważny**, rodzic zostaje przekierowany do procesu **ID Update**, w którym aktualizuje dane dowodu osobistego. Po aktualizacji może wrócić do procesu.
3. System pobiera listę CIF-ów dzieci powiązanych z CIF rodzica.
   - Jeśli nie ma żadnego powiązanego dziecka, rodzic nie może kontynuować: dziecko musi najpierw mieć założony rachunek.
4. Rodzic wybiera dziecko.
5. System sprawdza, czy dziecko ma od 7 do 12 lat.
   - Jeśli wiek jest poza tym przedziałem, nie można uruchomić usługi.
6. System uruchamia usługi bankowości elektronicznej dla rachunku dziecka.

## Reguły biznesowe

| Reguła | Skutek, gdy nie jest spełniona |
|---|---|
| Usługę uruchamia wyłącznie rodzic | Odmowa |
| CIF dziecka powiązany relacją z CIF rodzica | Odmowa: brak dziecka pod CIF rodzica |
| Dziecko ma CIF, czyli rachunek bankowy | Odmowa: najpierw trzeba założyć rachunek |
| Wiek dziecka 7–12 lat | Odmowa |
| Ważny dowód osobisty rodzica | Przekierowanie do procesu ID Update |

## Otwarte pytania

- Czy rodzic wraca do procesu automatycznie po zakończeniu ID Update?
- Co, jeśli dziecko ma już aktywną bankowość elektroniczną?
- Czy relacja rodzic–dziecko musi być określonego typu (np. przedstawiciel ustawowy)?
- Jakie dane dostępowe dostaje dziecko i jak są przekazywane?
