# Approssimazione della mediana e dei percentili per dati raggruppati in classi

Cerca la classe $[a_j,b_j)$ con $F_{j-1}\le\alpha n<F_j$. Usa $\alpha=1/2$ per la mediana e $h/100$ per il percentile $P_h$.

## Formula

$$
q_\alpha\simeq a_j+\frac{\alpha n-F_{j-1}}{F_j-F_{j-1}}(b_j-a_j)
$$

## Prerequisiti

- [Frequenze cumulate](cumulate.md)
- [Quantili](quantili.md)
