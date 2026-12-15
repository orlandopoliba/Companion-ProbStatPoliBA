# Principio di inclusione-esclusione per tre eventi

Somma le tre probabilità, sottrai le tre intersezioni a coppie e riaggiungi quella tripla. Con $A_1,A_2,A_3$ si ha:

## Formula

$$
\begin{aligned}\mathbb P\left(\bigcup_{i=1}^3 A_i\right)&=\sum_i\mathbb P(A_i)\\&-\sum_{i<j}\mathbb P(A_i\cap A_j)\\&+\mathbb P(A_1\cap A_2\cap A_3).\end{aligned}
$$

## Prerequisiti

- [Principio di inclusione-esclusione per due eventi](unione-due.md)
