# BRIKS 1.15.0-rc.2 — Foco, Boss Rush y bonificaciones

Base: 1.15.0-rc.1. 267 archivos desplegables: 254 intactos, 13 modificados, ninguno nuevo ni eliminado. Sin nuevas dependencias ni cambios en mapas, físicas, gráficos o formatos de guardado. RC preliminar; no declarar versión estable sin validación real.

## Cambios
- Inicio y regreso al menú: foco en el contenedor del menú, no en JUGAR. Se conserva el indicador de foco al navegar por teclado o mando.
- Boss Rush: CONTINUAR permite avanzar inmediatamente o esperar tres segundos. Una única operación consume la transición, evita el doble avance y conserva vidas/puntos. ABANDONAR RUSH abre confirmación y detiene la cuenta atrás; cancelar restaura la transición. Esc y botón de retorno del mando usan la confirmación.
- Bloque blindado H: +200 puntos al destruirlo, adicionales a la puntuación y combo normales. R y X no cambian. Cápsulas de penalización: VIDA -1 +300, INVERSO +150, BLOQUEO +200. Puntos fijos, independientes del combo; solo al recoger una cápsula, incluso si el escudo absorbe el efecto. No se premian proyectiles de jefe, penalizaciones directas ni cápsulas perdidas. La penalización original sigue aplicándose, también el reloj de Contrarreloj. Los puntos se conceden antes de un posible fin de partida. Sin migrar ni resetear récords anteriores; las nuevas puntuaciones pueden ser mayores.
- Feedback en el pie de partida, guía y estadísticas; sin aleatoriedad adicional en la presentación. Instrucciones de lanzamiento prioritarias si la bola está retenida.
- Versión 1.15.0-rc.2 sincronizada y SW generado con tools/build-sw.py.

## Pruebas
- 105 pruebas: 98 heredadas, 6 pruebas específicas de bonificaciones, 1 comparación adicional de puntuaciones reales. El test de caracterización original utiliza una proyección exclusiva del entorno de pruebas que resta cada bonificación al emitirse e ignora exclusivamente el evento nuevo; permite contrastar los hashes originales sin modificar la línea base 1.14.4. Una segunda simulación real compara las 148 referencias con bonificaciones activas (37 eventos de bonus, 7500 puntos extra), resultados, vidas, impactos, pasos, HP, RNG, mapas y cantidad de eventos. No se sustituye ni regenera la línea base histórica.
- Chromium aislado, 11 puntos: foco inicial, teclado, confirmación y cancelación, avance manual sin duplicados, avance automático, Esc, retorno sin foco marcado, puntuación y aviso en el HUD para blindado e inverso. Victories and drops induced; not a manual playthrough.
- Sintaxis de los módulos JS y SW; SHA-256 de los 265 recursos del SW; CRC de ZIP exterior e interior. Las pruebas del SW usan un entorno simulado.
- Pendiente: GPU WebGL física, mando y táctil reales, instalación/actualización real de PWA, partidas largas y equilibrio de las bonificaciones. No se repitió el renderizado de los escenarios acuáticos ni una auditoría completa. No se ejecutaron ESLint ni Prettier.

## Reproducción
Extraer ZIP exterior. Extraer el ZIP interior de QA solo en una copia local de briks/. No subir QA al servidor. Node 22 y Python 3: `npm test`, `npm run sw:check`. `npm run sw:build` para generar SW. Opcional: Playwright/Chromium, `python QA/browser-rc2.py . results/browser-rc2.json`. Los scripts de navegador anteriores se conservan como herramientas, no como resultados de esta versión. No incluye una copia del juego ni capturas ni dependencias instaladas.
