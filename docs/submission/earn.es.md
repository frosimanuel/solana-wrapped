# Postulación en Superteam Earn: versión corta en español

Para pegar. La versión completa, con el checklist y los riesgos, está en `docs/submission/earn.md` (en inglés, que es
lo que leen los jueces). Ola 3 (2026-12-15): todo lo de abajo se verificó en producción
(https://solwrap.chaosorder.dev, `main` a678c18), salvo dos páginas de la ola 4 que salen con este release: la de
exportar (`/w/<address>/export`, con el CSV y "Download everything") y `/why`. Antes de pegar, confirmá que las dos
respondan 200 en el deploy final.

**Título:** Solwrap: not another 2026 Wrapped. Your Solana trades, priced, and yours to take.

**En una línea:** Not another 2026 Wrapped: Solwrap junta Helius (qué hizo una billetera de Solana) con la API de
CoinGecko (cuánto valía cada token cada día, cola larga incluida) y te da el año entero, con precios, para llevártelo
a donde quieras.

**La idea:** todos están haciendo un Wrapped de 2026; nosotros no. Solwrap es la capa de datos debajo de tu año de
trading en Solana. Helius nos dice qué hizo la billetera: cada swap, token, monto y hora. CoinGecko nos dice cuánto
valía cada token cada día, antes y después, incluidos los tokens de cola larga de pump.fun (con el OHLCV onchain del
token y de su pool), y el día en que murió cada uno. Ninguna de las dos APIs sola puede decir cuánto te costaron tus
ventas, cómo te fue contra quedarte con SOL o cuándo murieron tus tokens. Juntas, sí.

**Descripción:** Not another 2026 Wrapped. Tus trades de Solana, con precio, y tuyos. Helius muestra qué hizo una
billetera; CoinGecko, cuánto valía cada token cada día, cola larga incluida, y cuándo murió. Juntos: cuánto te
costaron tus ventas y cada token muerto con su fecha. Llevate todo: recibo, ledger, CSV, schema y un servidor MCP que
cualquier IA puede consultar.

**Llevate todo:** una página por billetera, https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export, lista cada archivo con lo que trae, y
"Download everything" los baja en un zip:
- *Recibo* (Markdown o JSON): cada número del deck junto a su fuente, método y ventana, y lo que el reporte no pudo ver.
- *Libros*: un ledger en JSON y un CSV. Por token: swaps, volumen, primera y última actividad, fecha de muerte. Por
  día: swaps y precio de SOL. En las ocho billeteras demo el reporte guardado tiene cantidades y volumen, no montos
  por swap, así que ninguno de los dos archivos muestra cuánto se pagó ni la ganancia por token.
- *Un schema publicado* (https://solwrap.chaosorder.dev/schema/receipt.v1.json) y *llms.txt* (https://solwrap.chaosorder.dev/llms.txt).
- *Un servidor MCP*: `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp`.

Qué es Solwrap y por qué no es otro Wrapped, en una página: https://solwrap.chaosorder.dev/why

**La prueba, el deck. Probalo primero:** la billetera de ejemplo mihao abre al instante, sin claves:
https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ. Vendió $864 de MIHAO el 10
de noviembre, cinco días antes de que se multiplicara por 12: dejó $9.672 en la mesa. 

**Más con los mismos datos:**
- *Preguntarle a cualquier IA.* Sesiones reales de Claude, sin editar, sobre el año de mihao:
  https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/ask. Un comando conecta a Claude con el servidor MCP de solo lectura:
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

**Track:** Consumer Apps. **Links:** app https://solwrap.chaosorder.dev · exportar https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export · por qué https://solwrap.chaosorder.dev/why · repo
https://github.com/frosimanuel/solana-wrapped · video `<LINK DEL VIDEO>` · formato
https://solwrap.chaosorder.dev/schema/receipt.v1.json · autopsia https://solwrap.chaosorder.dev/autopsy

**No lo afirmes** (no se puede mostrar en la app hoy): ranking o percentil, "tus libros" con compras y ganancias por
token (en las billeteras demo la página dice que no los puede mostrar), el mint en mainnet o firmado con Phantom (solo está grabado en devnet,
con una billetera de prueba), y la cifra de mihao contra holdear SOL.
