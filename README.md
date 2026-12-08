# RayNative

Un recorrido por los **controles nativos del sistema** que raylang trae al teléfono en sus últimas
versiones. Cada control lo maneja el programa en raylang; la página (`www/`, HTML sin frameworks)
solo pide cosas con `window.ray.request` y pinta lo que le llega por `ui.eval_js`.

| Pestaña | Qué ejercita | API | Desde |
|---|---|---|---|
| Barras | tab bar del sistema con badge, ocultarla; nav bar con título grande, buscador, botón con icono, botón con menú, detalle con «atrás» | `ui.tab_bar`, `ui.hide_tab_bar`, `ui.nav_bar` (`back`, `leading`/`trailing`, `has_search`) | shell 1.27.120 |
| Diálogos | alerta, confirmación, mensaje de tres botones, `message_styled` | `ui.alert`, `ui.confirm`, `ui.message`, `ui.message_styled` | shell 1.27.120 |
| Menús | menú del sistema anclado a un botón: iconos, marca, desactivado, separador, submenú | `ui.popup_menu_at` | shell 1.27.120, iOS 17.4 |
| Sistema | 9 hápticos, hoja de compartir, portapapeles, selector de documentos, abrir enlace, apariencia, reducir transparencia | `ui.haptic`, `ui.share`, `ui.clipboard_*`, `ui.pick_files`, `ui.open_url`, `ui.set_appearance`, `ui.reduce_transparency` | 1.27.91–1.27.120 |
| Avisos | permiso, notificación ahora y en 10 s (sube el badge de la pestaña); llavero guardar/leer/borrar | `std/notify`, `std/keychain` | keychain iOS 1.27.117 |

En el escritorio las barras del sistema contestan `Err`, y la página dibuja las suyas.

## Uso

```
make test           # 12 tests contra el backend headless de std/ui (VM)
make test-native    # los mismos, como binarios nativos
make run            # en una ventana de escritorio
make bundle-ios     # genera RayNative-ios/; pon tu equipo en RayNative-ios/App.xcconfig (DEVELOPMENT_TEAM = …)
make install-ios DEVICE=<id de `xcrun devicectl list devices`>   # compila, instala y lanza
make ios-lib        # tras cambiar el código: rehace la librería sin tocar el proyecto Xcode
```

## Estado

| | |
|---|---|
| raylang | 1.27.129 (medida con 1.27.121) |
| Tests | 12/12 VM y nativo |
| iPhone 17 Pro (iOS 27.2.1) | probada a mano (1 dic 2026): todo funciona; los iconos `sf:` salen en el menú y la nav bar; `message_styled` se ve igual que `message`, como dice su doc |

## Hallazgos de dogfood

En `../findings/closed/2026-12/raynative-1.27.121.md`, re-medidos en `raynative-1.27.129.md`:

- **#520 ✅ [B]** `ray fmt` partía la cabecera de un `for` (`for ev in drain(\n app\n) {`) en vez
  de la línea larga de su cuerpo. Arreglado en 1.27.129: la cabecera vuelve a una línea.
- **#521 ✅ [D]** La doc de `MenuItem.icon` decía que `sf:` solo valía en macOS, pero
  `popup_menu_at` y `nav_bar` lo usan en iOS. La doc de 1.27.129 ya lo dice, con las alternativas
  separadas por `|`.
