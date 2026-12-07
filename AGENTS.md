# AGENTS.md — BRIKS

## Alcance y arquitectura
Fuente de verdad: árbol Git y versión de js/core/version.js. BRIKS es un arcade PWA sin frameworks. Game es dueño de las físicas y estado jugable. Usar js/app/ para coordinación, js/modes/ para políticas, js/engine/ para físicas, js/render/ para escena compartida y js/ui/ para interfaz. Reutilizar módulos existentes; no duplicar estado ni introducir dependencias circulares. Mantener Canvas como fallback de WebGL. Preparar separación de plataformas sin implementar una migración Homebrew no solicitada.

## Reglas obligatorias
- Cambios pequeños y verificables. No reescribir código ni reformatear módulos ajenos al alcance.
- Conservar los siete modos, los controles, las preferencias gráficas, el acceso offline y la compatibilidad con claves briks.*; respetar el retorno de write(), dirty/restoring y resetGeneration.
- Mantener las reglas de cada modo, orden de eventos, paso fijo de 120 Hz y secuencias RNG salvo cambios explícitos de diseño.
- Preservar interfaz pixel art/neo-brutalista, marco interno, accesibilidad y movimiento reducido.
- No cambiar el balance, textos, activos ni dependencias sin autorización. No subir fuentes, secretos, datos de jugadores, capturas pesadas ni node_modules.
- No editar sw.js manualmente. Tras cambios de recursos, sincronizar SemVer y ejecutar npm run sw:build; verificar npm run sw:check. No omitir integridad SHA-256.
- No declarar estable una prerelease sin aprobación del usuario. No publicar releases ni desplegar automáticamente.

## QA
Ejecutar npm test y npm run sw:check; revisar sintaxis, imports y diff. Conservar la línea base determinista de 1.14.4; no regenerarla para ocultar regresiones. Si cambia una regla de forma intencionada, caracterizar la diferencia y probar por separado. Probar siete modos, navegación, persistencia, backup/reset, PWA, Canvas/WebGL y controles según alcance. Distinguir pruebas reales, simuladas y pendientes. No inventar resultados.

## Entrega y Git
Antes de modificar: git status, identificar SHA base y versión. Trabajar en rama específica, preservar cambios del usuario, sin force-push. Revisar git diff --check. Generar diff binario completo con git diff --binary --full-index BASE HEAD, incluyendo altas, modificaciones, bajas y recursos. Verificar git apply --check sobre la base exacta. Entregar diff y resumen de cambios, pruebas y limitaciones. Actualizar CHANGELOG y registro de continuidad. ZIP de producción con briks/ y QA ligero separado dentro del ZIP exterior; QA sin copia del juego, capturas pesadas ni dependencias. Comprobar CRC de ambos ZIP y SHA-256 sobre la distribución extraída.

## Eficiencia
Leer únicamente módulos afectados, reutilizar pruebas, evitar auditorías repetidas, agentes redundantes y logs extensos. Registrar bloqueos reales. No modificar archivos no relacionados.
