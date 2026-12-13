# Servidor de acceso (Google Apps Script)

1. Crea una **hoja de cálculo de Google privada** (no la compartas con nadie).
2. Extensiones > Apps Script. Pega el contenido de `Codigo.gs` y guarda.
3. Ejecuta la función `instalar` una vez (autoriza los permisos). Crea las hojas Usuarios, Accesos, Codigos y Config y la limpieza diaria.
4. Implementar > Nueva implementación > Aplicación web. Ejecutar como: **yo**. Acceso: **cualquier persona**. Copia la URL (termina en `/exec`).
5. En la hoja **Config** escribe `whatsapp_admin` (10 dígitos, solo tú lo ves). Cambia `acceso_activo` a `SI` cuando quieras exigir el registro.
6. En `index.html` pega la URL en `TEL_URL` y completa los datos del aviso de privacidad (responsable, domicilio y correo).

## Cómo administras
- **Tu acceso como administrador es tu cuenta de Google.** No hay usuario ni contraseña dentro de la app.
- Hoja **Usuarios**: nombre, celular, alta, último acceso, accesos y minutos totales.
- Hoja **Accesos**: fecha, hora, celular y minutos de cada sesión.
- Hoja **Codigos**: el código de cada solicitud con un enlace «Enviar por WhatsApp» listo; lo tocas y mandas el mensaje.
- Interruptores en **Config**: `acceso_activo`, `cobro_activo`, `prueba_dias`, `retencion_meses`, `precio`, `aviso_version`. Si cambias el texto del aviso, sube `aviso_version` y todos lo volverán a aceptar.
- Para cobrar: pon `cobro_activo = SI` y escribe en `pagado_hasta` de la hoja Usuarios la fecha hasta la que pagó cada persona.
