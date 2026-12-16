# Retta di regressione lineare con metodo dei minimi quadrati

La retta $y=\hat a x+\hat b$ minimizza $\sum_i(y_i-ax_i-b)^2$. Se le ascisse non sono tutte uguali:

## Formula

$$
\begin{aligned}\hat a&=\frac{\sum_i x_i y_i-n\bar x\bar y}{\sum_i x_i^2-n\bar x^2}\\\hat b&=\bar y-\hat a\bar x\end{aligned}
$$

## Prerequisiti

- [Regressione lineare](041-regressione-lineare.md)
- [Dati di un campione bivariato](042-dati-di-un-campione-bivariato.md)
- [Media calcolata sui dati di un campione](019-media-calcolata-sui-dati-di-un-campione.md)
