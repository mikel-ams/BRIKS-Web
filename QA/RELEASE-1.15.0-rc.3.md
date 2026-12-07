# BRIKS 1.15.0-rc.3 — Animación de puntuación

Base: 1.15.0-rc.2. Cambio de presentación, sin modificar reglas ni balance.

## Implementación
- Cada incremento de puntos emite un evento visual con cantidad, tipo, total y posición de origen.
- Se muestran cifras flotantes cerca del bloque, bonificación o jefe que concede los puntos.
- Animación breve de escala, elevación y desvanecimiento; tonos diferenciados para puntos normales, combos, bonificaciones y jefes.
- Los avisos simultáneos buscan posiciones con menos solapamiento y la capa limita los elementos activos.
- La capa es común a Canvas y WebGL y se limpia al pausar, iniciar una partida, salir o mostrar resultados.
- Los eventos de presentación no se incorporan a telemetría, estadísticas, RNG ni persistencia.
- La caracterización histórica excluye el evento visual nuevo de su hash de jugabilidad; se mantiene intacta la línea base 1.14.4.

## Validación automatizada
La generación del paquete se condiciona a que GitHub Actions complete correctamente:
1. `npm test`
2. `npm run sw:check`
3. `git diff --check`
4. `python3 tools/package-release.py --output dist`

El empaquetador verifica CRC del ZIP exterior e interior, inventario de recursos y SHA-256 de todos los recursos precargados. El artefacto de Actions incluye el ZIP de producción y el diff binario completo respecto al commit base.

## Validación pendiente
- Prueba manual en Android y escritorio.
- Confirmar legibilidad durante cadenas de bloques y multibola.
- Verificar visualmente con Canvas y WebGL físicos en dispositivos reales.
- No declarar estable la versión RC sin esta validación.
