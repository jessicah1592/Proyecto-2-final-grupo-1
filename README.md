# CloudBox - Plataforma de Gestión y Almacenamiento Seguro de Archivos

Sistema web desarrollado con **React**, **Vite** y **Tailwind CSS** para la gestión personal de archivos en la nube, carpetas jerárquicas, previsualización multimedia interactiva, enlaces de descarga seguros con contraseña y expiración, chat comunitario integrado, planes de almacenamiento con pago simulado y panel de administración integral.

---

## Características Implementadas

### 1. Registro y Autenticación de Usuarios
- Formulario de registro completo que permite ingresar nombre, correo, contraseña, biografía y selección de foto de perfil (avatares predefinidos o subida de imagen propia desde el dispositivo).
- Inicio de sesión con validación de credenciales, bloqueo de cuentas suspendidas y verificación obligatoria de correo.
- Confirmación de cuenta y recuperación de contraseña mediante despacho de correo electrónico con códigos de 6 dígitos y enlaces directos (`?verify=` y `?reset=`).
- Buzón interactivo de notificaciones y correos del sistema en tiempo real para visualizar los correos recibidos, con botón de confirmación en 1 clic y soporte opcional para integración con EmailJS.

### 2. Gestión de Archivos
- Carga de archivos desde el dispositivo mediante selector o arrastrar y soltar (Drag and Drop), con verificación de cuota de almacenamiento disponible.
- Visualización en cuadrícula (Grid) y en lista (List), con buscador en tiempo real y filtros por tipo de archivo.
- Consulta de metadatos detallados (nombre, tipo MIME, tamaño en bytes/MB, fecha y hora de subida, propietario, carpeta y contador de descargas).
- Previsualización directa en la aplicación sin necesidad de descarga:
  - **Imágenes**: visualizador con zoom y rotación 90°.
  - **Audio**: reproductor interactivo con controles de reproducción.
  - **Video**: reproductor de video HTML5 de alta definición.
  - **Documentos y Código**: visor de documentos PDF y visor de texto/código formateado.
- Descarga directa de archivos a la computadora.
- Eliminación a la papelera con deshabilitación automática de sus enlaces de descarga asociados.

### 3. Gestión de Carpetas
- Creación de carpetas personalizadas con paleta de colores distintivos y estructura en árbol (subcarpetas anidadas).
- Mover archivos entre carpetas (lo quita de la carpeta anterior).
- Duplicar archivos (crea una copia independiente que ocupa almacenamiento adicional dentro del plan del usuario).
- Al eliminar una carpeta, todos los archivos que contiene y sus enlaces de descarga asociados se trasladan a la papelera.
- Papelera de reciclaje con opción para restaurar elementos o vaciar permanentemente liberando espacio en la cuenta.

### 4. Panel de Administración y Moderación
- Vista exclusiva para el usuario administrador con permisos globales.
- Auditoría de todos los archivos de cualquier usuario de la plataforma.
- Restricción de archivos con motivo específico (bloquea la visualización pública) y eliminación definitiva.
- Moderación y eliminación definitiva de carpetas.
- Moderación del chat comunitario (marcar mensajes inapropiados o eliminarlos).
- Control de usuarios: bloqueo/desbloqueo de cuentas, restablecimiento directo de contraseñas y ajuste de cuotas de almacenamiento.

### 5. Enlaces de Descarga Múltiples y Personalizados
- Generación de enlaces de descarga tanto para archivos individuales como para carpetas completas.
- Múltiples enlaces simultáneos por archivo o carpeta, cada uno con su propio título, clave de acceso y fecha de expiración opcional.
- Dos modalidades de contraseña:
  - Incluida directamente en el enlace URL para acceso inmediato.
  - Entregada por separado, solicitando al destinatario ingresar la contraseña en el portal.
- Revocación independiente de cualquier enlace sin alterar los demás enlaces activos.
- Portal público de descarga (`?share=TOKEN`) con validación de clave, comprobación de expiración, previsualización y descarga individual o masiva de carpetas.

### 6. Chat Integrado
- Comunicación entre usuarios registrados con actualización inmediata.
- Identificación de usuario con avatar, nombre y hora.
- Herramientas de moderación en tiempo real para el administrador.

### 7. Planes de Almacenamiento y Pago Simulado
- Planes disponibles:
  - **Gratuito**: 5 GB ($0.00 / mes)
  - **Básico**: 50 GB ($9.99 / mes)
  - **Premium**: 1 TB ($24.99 / mes)
- Tabla comparativa con precio, cuota, beneficios y una marca visible para el plan actual.
- Formulario de pago simulado con tarjeta de crédito/débito; los cambios se guardan para la cuenta activa y la activación del plan gratuito no solicita tarjeta.
- Si se reduce la cuota por debajo del uso actual, se bloquean nuevas cargas y copias hasta liberar espacio, sin borrar ni restringir la consulta o descarga de los archivos existentes; el servidor también valida la cuota al guardar cada archivo.

### 8. Panel de Estadísticas Personales
- Gráfico circular de porcentaje de almacenamiento utilizado vs total disponible.
- Desglose detallado por tipo de archivo (Imágenes, Videos, Audios, Documentos/PDF, Otros) con peso y porcentaje.
- Archivos más descargados, carpeta con más archivos y métricas de cuenta consultadas directamente desde SQLite.
- Actualización manual y exportación del informe en CSV, TXT o JSON.

---

## Cuentas de Acceso Preconfiguradas para Pruebas

| Rol | Correo Electrónico | Contraseña | Plan |
| :--- | :--- | :--- | :--- |
| **Super Administrador** | `admin@cloudbox.com` | `admin123` | Premium (1 TB) |
| **Usuario Básico (Jessica)** | `jessica@ceutec.edu` | `jessica123` | Básico (50 GB) |
| **Usuario Gratuito (Carlos)**| `carlos@cloudbox.com` | `user123` | Gratuito (5 GB) |

*Nota: La barra de navegación superior incluye un selector rápido de cuentas para alternar de forma instantánea entre perfiles sin necesidad de escribir las credenciales.*

---

## Base de Datos SQLite

El proyecto almacena toda la persistencia (usuarios, sesiones, carpetas, archivos, enlaces de descarga, mensajes de chat y correos) en una base de datos **SQLite** ubicada en `database/cloudbox.sqlite`, gestionada por el servidor Express (`server/index.js` y `server/db.js`).

## Instrucciones para Ejecutar el Proyecto

1. Instalar las dependencias (si no se han instalado):
```bash
npm install
```

2. Iniciar la aplicación completa (servidor SQLite en el puerto `5000` + frontend Vite en el puerto `3000`):
```bash
npm run dev
```

3. Abrir en el navegador en `http://localhost:3000`.

4. Para generar el paquete de producción:
```bash
npm run build
```
