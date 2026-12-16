# Dati anomali e sospetti

Si misura quanto il dato cade sotto $Q_1$ o sopra $Q_3$.

È **anomalo** se
$$
x < Q_1 - 3 \cdot IQR \quad \text{oppure} \quad x > Q_3 + 3 \cdot IQR .
$$

È **sospetto** se
$$
x < Q_1 - 1.5 \cdot IQR \quad \text{oppure} \quad x > Q_3 + 1.5 \cdot IQR .
$$

## Prerequisiti

- [Quartili](032-quartili-esclusivi-ed-inclusivi.md)
- [Range interquartile](036-range-interquartile.md)
