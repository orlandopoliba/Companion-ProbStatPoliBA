# Percentili

L’$h$-esimo percentile $P_h$ individua la posizione corrispondente a $h/100$ nei dati ordinati, con $h$ intero da 1 a 99. Usa lo stesso procedimento dei quartili: scegli il criterio inclusivo o esclusivo e interpola se la posizione non è intera. Il criterio esclusivo richiede una posizione compresa tra il primo e l’ultimo dato.

## Formula

$$
u_{\mathrm{esc}}=(n+1)\frac{h}{100},
\qquad u_{\mathrm{inc}}=1+(n-1)\frac{h}{100}.
$$

## Prerequisiti

- [Quartili esclusivi e inclusivi](quartili.md)
