# BRIKS 1.15.0-rc.3
Base: 1.15.0-rc.2. Nueva capa visual de puntuación. Cada incremento de puntos emite un evento de presentación con cantidad, tipo y coordenadas del origen; la interfaz muestra un número flotante con entrada, elevación y salida. Los avisos simultáneos buscan posiciones libres y el número de elementos activos se limita para evitar saturación.

Sin cambios en balance, resultados de puntuación, físicas, paso fijo de 120 Hz, RNG, guardados, claves briks.*, modos, telemetría ni controles. Las cifras se limpian al pausar, iniciar otra partida, salir o mostrar resultados. Canvas y WebGL comparten la misma capa DOM.

La caracterización histórica excluye el evento visual nuevo de su hash de jugabilidad; pruebas específicas verifican el contrato de los eventos de puntuación y bonificación. El ZIP de producción contiene briks/ y un ZIP de QA ligero separado, sin duplicar el juego. Validación automatizada y empaquetado se ejecutan en GitHub Actions; la validación física en dispositivos reales sigue pendiente.
