# Postulación en Superteam Earn: versión corta en español

Para pegar. La versión completa, con el checklist y los riesgos, está en `docs/submission/earn.md` (en inglés, que es
lo que leen los jueces). Ola 3 (2026-12-15): todo lo de abajo se verificó en producción
(https://solwrap.chaosorder.dev, `main` a678c18).

**Título:** Solana Wrapped: Not another 2026 Wrapped

**En una línea:** Not another 2026 Wrapped. Encontrá la venta que más te costó, y cada token que tuviste que murió,
con el día en que murió: pegás cualquier billetera de Solana, con precios diarios de la API de CoinGecko.

**La idea:** Helius nos dice qué hizo la billetera: cada swap, sus montos, su hora. CoinGecko nos dice cuánto valía
cada token cada día, antes y después, incluidos los tokens de cola larga (con el OHLCV onchain del token y de su pool),
y el día en que murió cada uno. Juntos dicen lo que ninguna de las dos APIs dice sola: la venta que más te costó,
cuánto te habría dejado quedarte con SOL, y cuándo murieron tus tokens.

**Descripción:** Not another 2026 Wrapped. Encontrá la venta que más te costó: pegá cualquier billetera de Solana y
mirá cuánto le costó vender temprano, dibujado con los cierres diarios del token. Después, cada token que tuvo y que
murió, con el día en que pasó. Después, usá tu año: preguntale a cualquier IA, desafiá a un amigo, revisá el recibo
de cada número y abrí tus libros. Cada dólar es un precio de CoinGecko.

**Probalo primero:** la billetera de ejemplo mihao abre al instante, sin claves:
https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ. Vendió $864 de MIHAO el 10
de noviembre, cinco días antes de que se multiplicara por 12: dejó $9.672 en la mesa. 

**Qué podés hacer con tu año:**
- *Preguntarle a cualquier IA.* Un comando conecta a Claude con el servidor MCP de solo lectura:
  `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp`. Preguntale por qué el año de mihao termina el 13 de
  noviembre y el recibo responde con su campo: se dejan de leer las transacciones a las 5.000 (`truncated`). ¿Sin MCP?
  Descargá el recibo (https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) y pegalo en cualquier asistente con la instrucción de una línea.
- *Desafiar a un amigo.* mihao contra FKey termina 5 a 1: https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND. "Send the duel" o X para mandarlo.
- *El recibo, con cada fuente.* https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt?lang=es pone cada cifra junto a su fuente, método y ventana (los
  $9.672 son `extras.counterfactuals[41].missedUsd`, precio de OHLCV onchain de CoinGecko) y cierra con lo que el
  reporte no pudo ver.
- *Tus libros.* https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books: los tokens más operados (MIHAO: 50 swaps, $12.565 movidos), el cementerio con
  fechas y un ledger en JSON para descargar.

**Qué es nuevo desde el 1 de diciembre:** todo. Es un proyecto nuevo: el primer commit es del 2026-12-01 y no se
reusó código de proyectos anteriores (solo la lista de versiones de librerías, decisión D-007).

**Track:** Consumer Apps. **Links:** app https://solwrap.chaosorder.dev · repo
https://github.com/frosimanuel/solana-wrapped · video `<LINK DEL VIDEO>` · formato
https://solwrap.chaosorder.dev/schema/receipt.v1.json · autopsia https://solwrap.chaosorder.dev/autopsy

**No lo afirmes** (no se puede mostrar en la app hoy): ranking o percentil, "tus libros" con compras y ganancias por
token (en las billeteras demo la página dice que no los puede mostrar), la página `/ask` (todavía no está en
producción), el mint en mainnet o firmado con Phantom (solo está grabado en devnet,
con una billetera de prueba), y la cifra de mihao contra holdear SOL.
