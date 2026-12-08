# BRIKS 1.15.0-rc.4 — Feedback de vidas y contador de puntuación

Base: 1.15.0-rc.3. Cambio exclusivamente visual del HUD.

## Implementación
- Al perder vida, el corazón correspondiente cae desde su posición, se desvanece y se fragmenta en píxeles; un indicador breve comunica la pérdida y las vidas restantes.
- Al ganar una vida, el corazón nuevo aparece con una animación pop-in. El contador de reservas `+N` conserva el límite visual actual.
- La puntuación superior cuenta suavemente desde el número mostrado hasta el total real; reinicios o decrementos se sincronizan inmediatamente.
- Se respeta `prefers-reduced-motion`.
- No se modifican el motor, balance, puntuación concedida, vidas reales, RNG, persistencia, telemetría ni controles.

## Validación automatizada
La generación del paquete se condiciona a:
1. `npm test`
2. `npm run sw:check`
3. `git diff --check`
4. `python3 tools/package-release.py --output dist`

## Validación pendiente
- Prueba manual en Android y escritorio, incluyendo pérdidas consecutivas, ganancias por power-up y recompensa de jefe.
- Confirmar legibilidad del aviso durante multibola y escenas de jefe.
