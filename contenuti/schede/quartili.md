# Quartili esclusivi e inclusivi

Dopo aver ordinato i dati, i tre quartili individuano le posizioni corrispondenti al 25%, 50% e 75%. Per il quartile $Q_j$, con $j=1,2,3$, il metodo **esclusivo** e quello **inclusivo** danno le posizioni qui sotto, contando il primo dato come posizione 1.

Se la posizione $u$ non è intera, scrivila come $k+r$ e interpola tra $x_k$ e $x_{k+1}$. Se è intera, prendi il dato in quella posizione. Il metodo esclusivo richiede che la posizione cada tra il primo e l’ultimo dato. I due metodi danno la stessa mediana $Q_2$.

## Formula

$$
\begin{aligned}
u_{\mathrm{esc}} &= (n+1)\frac{j}{4}, \\
u_{\mathrm{inc}} &= 1+(n-1)\frac{j}{4}, \\
Q_j &= (1-r)x_k + r x_{k+1} \quad (u=k+r,\;0<r<1).
\end{aligned}
$$

## Prerequisiti

- [Dati di un campione](dati-campione.md)
