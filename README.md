# Gestión de Préstamos Tecnológicos · UTP

Prototipo académico del Centro Regional de Panamá Oeste de la Universidad Tecnológica de Panamá. Incluye inventario, solicitudes, préstamos, devoluciones, historial, usuarios y reportes.

## Ejecutar el proyecto

Requiere Node.js 20.9 o posterior y pnpm. Si Corepack está disponible, pnpm se activa automáticamente con la versión fijada en `package.json`.

Este proyecto usa pnpm como gestor de paquetes.

```bash
pnpm install
pnpm dev
```

En la primera visita se abre **Inicio** con la cuenta de Juan González para facilitar la presentación. Para cambiar de rol, abre el menú del perfil y selecciona **Cerrar sesión**. [Abrir Inicio](http://127.0.0.1:3000/inicio) · [Abrir acceso](http://127.0.0.1:3000/login)

Para verificar TypeScript y ejecutar la compilación de producción:

```bash
pnpm typecheck
pnpm build
pnpm start
```

Detén el servidor de desarrollo antes de ejecutar `pnpm start` si ambos usan el puerto 3000.

## Cuentas de demostración

En la pantalla de acceso, selecciona una cuenta y presiona **Ingresar a la plataforma**. El acceso simulado usa selección de cuenta y funciona sin contraseña.

| Rol | Cuenta ficticia | Alcance |
| --- | --- | --- |
| Administrador | Juan González · `admin@demo.example` | Acceso a todos los módulos, gestión de cuentas y restablecimiento de datos |
| Encargado | Elena Castillo · `encargado@demo.example` | Inventario, solicitudes, entregas, devoluciones e historial operativo |
| Solicitante | María Pérez · `solicitante@demo.example` | Consulta de equipos, creación de solicitudes y seguimiento de sus propios préstamos |

## Demostración del flujo

1. Ingresa como María y elige un equipo disponible, por ejemplo **LT-0012**. Abre sus acciones y selecciona **Solicitar equipo**. Indica el motivo y envía el formulario.
2. Ingresa como Elena y busca la solicitud en **Solicitudes**. Ábrela y presiona **Aprobar**. El equipo pasa a **Reservado**.
3. En la solicitud aprobada o en **Préstamos**, selecciona **Registrar entrega**. Al confirmar, el equipo pasa a **Prestado**.
4. Abre el préstamo o el módulo **Devoluciones** y registra la recepción. Elige **Buen estado** para devolver el equipo al inventario operativo o **Con daños** para enviarlo a **Mantenimiento**.
5. Consulta los movimientos en **Historial**. Como Juan puedes ver los gráficos y exportar los registros en CSV desde **Reportes**.

El conjunto inicial contiene 142 equipos disponibles, 38 préstamos activos (5 ya vencidos) y 12 solicitudes pendientes. El calendario y los vencimientos se generan en relación con el día en que se inicializa o se restablece la demostración. Los formularios y los reportes usan la hora del Centro Regional en Panamá. La distribución por estado del reporte refleja el inventario actual.

Los datos y la sesión se guardan en LocalStorage por navegador y origen. Para recuperar el conjunto inicial usa **Menú del perfil → Restablecer datos** como administrador. La selección de cuenta y los permisos son simulaciones en el navegador. Todos los datos personales son ficticios.

## Estructura

- `src/app` contiene las rutas de Next.js App Router y la composición de las pantallas.
- `src/components` contiene la interfaz y los formularios reutilizables.
- `src/context` sincroniza la sesión y los datos locales.
- `src/services` implementa las transiciones del inventario y la agregación de reportes.
- `src/schemas`, `src/types` y `src/data` contienen las validaciones, los modelos y los datos de demostración.

El diseño usa Inter, Tailwind CSS, Lucide React y Recharts. Los formularios combinan React Hook Form y Zod, y los avisos usan Sonner.

Las dos versiones del escudo se tomaron del sitio institucional. [Logos para Medios Digitales de la UTP](https://utp.ac.pa/logos-para-medios-digitales)

Las miniaturas ilustrativas del inventario se generaron con ImageGen y se guardaron en `public/images/equipos/miniaturas.png`.

<details>
<summary>Prompt de las miniaturas</summary>

> Create one square product photography contact sheet asset for small academic IT inventory thumbnails, precisely 4 columns by 3 rows of equal cells on pure white, objects centered in each cell with a 20% white inset, no borders, no text, no labels, no branding, soft studio light, natural gray/black hardware. Exact order left to right: row 1 open graphite laptop with a subdued purple screen, open silver laptop with blue gray screen, white video projector, dark gray video projector. Row 2 black coiled HDMI cable with two HDMI tips, compact silver USB-C to HDMI adapter with a short pigtail, black desktop USB microphone on little stand, black handheld wireless microphone. Row 3 white electric power strip, two small black desktop speakers, black keyboard and mouse together, black laptop power charger with wire. All 12 cells are equally spaced in a strict grid over the full square canvas; no object crosses its cell.

</details>

