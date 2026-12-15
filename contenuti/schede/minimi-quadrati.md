# Retta di regressione lineare con metodo dei minimi quadrati

La retta $y=\hat a x+\hat b$ minimizza $\sum_i(y_i-ax_i-b)^2$. Se le ascisse non sono tutte uguali:

## Formula

$$
\begin{aligned}\hat a&=\frac{\sum_i x_i y_i-n\bar x\bar y}{\sum_i x_i^2-n\bar x^2}\\\hat b&=\bar y-\hat a\bar x\end{aligned}
$$

## Prerequisiti

- [Regressione lineare](regressione.md)
- [Dati di un campione bivariato](dati-bivariati.md)
- [Media calcolata sui dati di un campione](media-dati.md)
