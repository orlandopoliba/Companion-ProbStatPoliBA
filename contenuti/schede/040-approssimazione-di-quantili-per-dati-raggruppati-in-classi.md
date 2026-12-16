# Approssimazione di quantili per dati raggruppati in classi

Siano $I_1,\ldots,I_k$ le classi ordinate in cui sono raggruppati gli $n$ dati di un campione. Per ogni classe $I_j=[a_j,b_j)$ sia $F_j$ la frequenza assoluta cumulata, con $F_0=0$. La frequenza relativa cumulata è $F_j/n$.

Per approssimare il quantile $q_\alpha$ di ordine $0<\alpha<1$, si individua la classe $I_j$ tale che
$$
\frac{F_{j-1}}{n}\le\alpha<\frac{F_j}{n}.
$$

Il peso $\lambda_j$ indica quale frazione dell’ampiezza della classe percorrere a partire da $a_j$. Il quantile si approssima con una **media pesata** dei due estremi.

## Formula

$$
\begin{aligned}
\lambda_j &= \frac{\alpha-\frac{F_{j-1}}{n}}{\frac{F_j}{n}-\frac{F_{j-1}}{n}}, \\[6pt]
q_\alpha &\simeq (1-\lambda_j)a_j+\lambda_j b_j.
\end{aligned}
$$

## Prerequisiti

- [Dati raggruppati in classi](011-dati-raggruppati-in-classi.md)
- [Frequenze cumulate](039-frequenze-cumulate.md)
- [Quantili](035-quantili.md)
- [Media pesata](020-media-pesata.md)
