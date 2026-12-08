# BRIKS — AMS Arcade

Videojuego arcade de bloques para web, instalable como PWA. JavaScript ES Modules, Canvas 2D y Three.js, sin frameworks.

**Versión actual:** 1.15.0-rc.5 (candidata a estable; validación física y PWA real pendientes).

## Juego

- Campaña: 100 niveles y diez jefes.
- Infinito: generación procedural con semillas y dificultad adaptativa.
- Marathon: resistencia y reconstrucción de bloques.
- Contrarreloj: 120 segundos, penalizaciones temporales.
- Reto Diario: fecha UTC, calendario histórico y trofeos mensuales.
- Boss Rush: diez jefes consecutivos.
- Fantasma: reproducción visual de mejores recorridos de campaña.

Controles mediante teclado, ratón, táctil y mando. Progreso, estadísticas, ajustes y copias de seguridad locales. La PWA precarga los recursos esenciales; Three.js y Stack Sans Notch se cargan desde servicios externos, con alternativas locales de renderizado y tipografía.

## Desarrollo

Una vez importado el código inicial, ejecutar en la raíz (Node.js 22 y Python 3):

```sh
npm test
npm run sw:check
python3 -m http.server 8000
```

Abrir http://localhost:8000. No utilizar file://. Para modificar recursos desplegables, actualizar la versión y ejecutar `npm run sw:build`.

## Distribución

`python3 tools/package-release.py` prepara un ZIP con la carpeta desplegable `briks/` y un ZIP ligero de QA independiente. Subir únicamente `briks/` al servidor HTTPS. No desplegar la raíz del repositorio ni los archivos de desarrollo.

## Documentación

- [AGENTS.md](AGENTS.md): normas de trabajo y regresión.
- [CONTRIBUTING.md](CONTRIBUTING.md): commits, diffs y entregas.
- [CHANGELOG.md](CHANGELOG.md): cambios por versión.
- [LICENSE](LICENSE): situación de licencia del proyecto.
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): dependencias y licencias externas.
- [SECURITY.md](SECURITY.md): comunicación de vulnerabilidades.

La primera importación parte del ZIP de producción rc.2 verificado. El código y QA se han actualizado desde el ZIP de producción rc.5; véase [el informe de validación](QA/RELEASE-1.15.0-rc.5.md). El estado de publicación se comprueba en el árbol Git; este README no certifica por sí solo la presencia del código ni una versión estable.
