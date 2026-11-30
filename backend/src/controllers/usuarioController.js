'use strict';

const db = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ==========================================
// VALIDACIONES
// ==========================================

const limpiar = (valor) =>
  typeof valor === 'string' ? valor.trim() : '';

const normalizarCorreo = (valor) =>
  limpiar(valor).toLowerCase();

// Los datos de identidad no deben contener números ni símbolos arbitrarios.
// Admite nombres y apellidos compuestos, tildes, apóstrofes y guiones.
const nombrePersonaValido = (valor) =>
  typeof valor === 'string' &&
  valor.length >= 2 &&
  valor.length <= 150 &&
  /^\p{L}+(?:[ '\u2019-]\p{L}+)*$/u.test(valor);

const correoValido = (email) =>
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const passwordValido = (password) =>
  typeof password === 'string' &&
  password.length >= 12 &&
  Buffer.byteLength(password, 'utf8') <= 72;

// Solo para el registro público de apoderados.
// No cambia las contraseñas de cuentas ya existentes.
const claveSeguraRegistro = (password) =>
  passwordValido(password) &&
  /\p{Lu}/u.test(password) &&
  /\p{Ll}/u.test(password) &&
  /[0-9]/.test(password) &&
  /[^\p{L}\p{N}\s]/u.test(password);

const idValido = (valor) =>
  /^\d+$/.test(String(valor)) &&
  Number.isSafeInteger(Number(valor)) &&
  Number(valor) > 0 &&
  Number(valor) <= 2147483647;

const errorDeRegistro = (res, error) => {
  if (error.code === '23505') {
    return res.status(409).json({
      error: 'Ya existe una cuenta con esos datos.'
    });
  }

  console.error('[USUARIOS] Error de registro:', error);

  return res.status(500).json({
    error: 'No se pudo completar el registro.'
  });
};

// Evita crear simultáneamente dos cuentas
// con el mismo correo.
const bloquearCorreo = (cliente, email) =>
  cliente.query(
    `SELECT pg_advisory_xact_lock(
      72514,
      hashtext($1::text)
    )`,
    [email]
  );

// Evita operaciones simultáneas que podrían
// desactivar al último administrador.
const bloquearGestionUsuarios = (cliente) =>
  cliente.query(
    'SELECT pg_advisory_xact_lock(72515, 1)'
  );

// Registra cambios administrativos.
const registrarAuditoria = (
  cliente,
  { objetivo, actor, accion, anterior, nuevo, motivo }
) =>
  cliente.query(
    `
      INSERT INTO public.auditoria_usuarios (
        id_usuario_objetivo,
        id_usuario_actor,
        accion,
        estado_anterior,
        estado_nuevo,
        motivo
      )
      VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [
      objetivo,
      actor,
      accion,
      anterior,
      nuevo,
      motivo || null
    ]
  );

// ==========================================
// 1. OBTENER USUARIOS
// ==========================================

const obtenerUsuarios = async (req, res) => {
  const archivo = req.query.archivo;

  const filtro =
    archivo === 'archivados'
      ? 'WHERE archivado_en IS NOT NULL'
      : archivo === 'todos'
        ? ''
        : 'WHERE archivado_en IS NULL';

  try {
    const resultado = await db.query(`
      SELECT
        id_usuario,
        nombres,
        email,
        rol,
        estado,
        fecha_creacion,
        archivado_en,
        archivado_por,
        motivo_archivo
      FROM public.usuarios
      ${filtro}
      ORDER BY id_usuario DESC
    `);

    return res.status(200).json(resultado.rows);

  } catch (error) {
    console.error(
      '[USUARIOS] Error consultando:',
      error
    );

    return res.status(500).json({
      error: 'Error al obtener usuarios.'
    });
  }
};

// ==========================================
// 2. CREAR USUARIO DE SECRETARÍA
// ==========================================

const crearUsuario = async (req, res) => {
  const { nombres, correo, password } = req.body || {};

  const nombreLimpio = limpiar(nombres);
  const email = normalizarCorreo(correo);

  if (
    nombreLimpio.length < 2 ||
    nombreLimpio.length > 150
  ) {
    return res.status(400).json({
      error: 'Ingresa un nombre válido.'
    });
  }

  if (!correoValido(email)) {
    return res.status(400).json({
      error: 'El correo electrónico no es válido.'
    });
  }

  if (!passwordValido(password)) {
    return res.status(400).json({
      error:
        'La contraseña debe tener al menos 12 caracteres y un máximo de 72 bytes.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    await bloquearCorreo(cliente, email);

    const existe = await cliente.query(
      `
        SELECT id_usuario
        FROM public.usuarios
        WHERE LOWER(email) = $1
      `,
      [email]
    );

    if (existe.rows.length > 0) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'Este correo electrónico ya está registrado.'
      });
    }

    const hash = await bcrypt.hash(password, 12);

    const resultado = await cliente.query(
      `
        INSERT INTO public.usuarios (
          nombres,
          email,
          password_hash,
          rol,
          estado
        )
        VALUES ($1, $2, $3, 'Secretaria', 'Activo')
        RETURNING
          id_usuario,
          nombres,
          email,
          rol,
          estado
      `,
      [nombreLimpio, email, hash]
    );

    await cliente.query('COMMIT');

    return res.status(201).json(resultado.rows[0]);

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    return errorDeRegistro(res, error);

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 3. ACTIVAR O SUSPENDER CUENTA
// ==========================================

const cambiarEstadoUsuario = async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body || {};
  const motivoEstado = limpiar(req.body?.motivo);

  if (!idValido(id)) {
    return res.status(400).json({
      error: 'Identificador de usuario inválido.'
    });
  }

  if (!['Activo', 'Inactivo'].includes(estado)) {
    return res.status(400).json({
      error: 'El estado debe ser Activo o Inactivo.'
    });
  }

  if (motivoEstado.length > 500) {
    return res.status(400).json({
      error: 'El motivo no puede superar 500 caracteres.'
    });
  }

  const objetivoId = Number(id);
  const actorId = Number(req.usuario?.id_usuario);

  if (
    objetivoId === actorId &&
    estado === 'Inactivo'
  ) {
    return res.status(403).json({
      error: 'No puedes suspender tu propia cuenta.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    await bloquearGestionUsuarios(cliente);

    const consulta = await cliente.query(
      `
        SELECT
          id_usuario,
          nombres,
          rol,
          estado,
          archivado_en
        FROM public.usuarios
        WHERE id_usuario = $1
        FOR UPDATE
      `,
      [objetivoId]
    );

    const usuario = consulta.rows[0];

    if (!usuario) {
      await cliente.query('ROLLBACK');

      return res.status(404).json({
        error: 'Usuario no encontrado.'
      });
    }

    if (usuario.archivado_en) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error:
          'La cuenta está archivada. Restáurala antes de cambiar su estado.'
      });
    }

    if (usuario.estado === estado) {
      await cliente.query('COMMIT');

      return res.json(usuario);
    }

    // Proteger al último Administrador activo.
    if (
      usuario.rol === 'Administrador' &&
      estado === 'Inactivo'
    ) {
      const activos = await cliente.query(`
        SELECT COUNT(*)::integer AS total
        FROM public.usuarios
        WHERE rol = 'Administrador'
          AND estado = 'Activo'
          AND archivado_en IS NULL
      `);

      if (activos.rows[0].total <= 1) {
        await cliente.query('ROLLBACK');

        return res.status(409).json({
          error:
            'No puedes suspender al último Administrador activo.'
        });
      }
    }

    const actualizado = await cliente.query(
      `
        UPDATE public.usuarios
        SET estado = $1
        WHERE id_usuario = $2
        RETURNING
          id_usuario,
          nombres,
          email,
          rol,
          estado,
          archivado_en
      `,
      [estado, objetivoId]
    );

    await registrarAuditoria(cliente, {
      objetivo: objetivoId,
      actor: actorId,
      accion: 'cambio_estado',
      anterior: usuario.estado,
      nuevo: estado,
      motivo:
        motivoEstado ||
        (
          estado === 'Inactivo'
            ? 'Acceso suspendido desde Administración'
            : 'Acceso reactivado desde Administración'
        )
    });

    await cliente.query('COMMIT');

    return res.json(actualizado.rows[0]);

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    console.error(
      '[USUARIOS] Error cambiando estado:',
      error
    );

    return res.status(500).json({
      error: 'No se pudo cambiar el estado del usuario.'
    });

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 4. ARCHIVAR USUARIO
// ==========================================

const archivarUsuario = async (req, res) => {
  const { id } = req.params;
  const motivo = limpiar(req.body?.motivo);

  if (!idValido(id)) {
    return res.status(400).json({
      error: 'Identificador inválido.'
    });
  }

  if (
    motivo.length < 8 ||
    motivo.length > 500
  ) {
    return res.status(400).json({
      error:
        'Indica un motivo de archivo de 8 a 500 caracteres.'
    });
  }

  const objetivoId = Number(id);
  const actorId = Number(req.usuario?.id_usuario);

  if (objetivoId === actorId) {
    return res.status(403).json({
      error: 'No puedes archivar tu propia cuenta.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    await bloquearGestionUsuarios(cliente);

    const consulta = await cliente.query(
      `
        SELECT
          id_usuario,
          rol,
          estado,
          archivado_en
        FROM public.usuarios
        WHERE id_usuario = $1
        FOR UPDATE
      `,
      [objetivoId]
    );

    const usuario = consulta.rows[0];

    if (!usuario) {
      await cliente.query('ROLLBACK');

      return res.status(404).json({
        error: 'Usuario no encontrado.'
      });
    }

    if (usuario.rol === 'Administrador') {
      await cliente.query('ROLLBACK');

      return res.status(403).json({
        error:
          'Las cuentas de Administrador están protegidas contra el archivo.'
      });
    }

    if (usuario.archivado_en) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'La cuenta ya está archivada.'
      });
    }

    if (usuario.estado !== 'Inactivo') {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'Primero suspende el acceso de esta cuenta.'
      });
    }

    const actualizado = await cliente.query(
      `
        UPDATE public.usuarios
        SET
          archivado_en = NOW(),
          archivado_por = $1,
          motivo_archivo = $2
        WHERE id_usuario = $3
        RETURNING
          id_usuario,
          nombres,
          email,
          rol,
          estado,
          archivado_en,
          archivado_por,
          motivo_archivo
      `,
      [actorId, motivo, objetivoId]
    );

    await registrarAuditoria(cliente, {
      objetivo: objetivoId,
      actor: actorId,
      accion: 'archivo',
      anterior: usuario.estado,
      nuevo: 'Archivado',
      motivo
    });

    await cliente.query('COMMIT');

    return res.json({
      mensaje: 'Cuenta archivada sin eliminar su historial.',
      usuario: actualizado.rows[0]
    });

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    console.error(
      '[USUARIOS] Error archivando:',
      error
    );

    return res.status(500).json({
      error: 'No se pudo archivar la cuenta.'
    });

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 5. RESTAURAR USUARIO
// ==========================================

const restaurarUsuario = async (req, res) => {
  const { id } = req.params;

  if (!idValido(id)) {
    return res.status(400).json({
      error: 'Identificador inválido.'
    });
  }

  const objetivoId = Number(id);
  const actorId = Number(req.usuario?.id_usuario);

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    await bloquearGestionUsuarios(cliente);

    const consulta = await cliente.query(
      `
        SELECT
          id_usuario,
          estado,
          archivado_en
        FROM public.usuarios
        WHERE id_usuario = $1
        FOR UPDATE
      `,
      [objetivoId]
    );

    const usuario = consulta.rows[0];

    if (!usuario) {
      await cliente.query('ROLLBACK');

      return res.status(404).json({
        error: 'Usuario no encontrado.'
      });
    }

    if (!usuario.archivado_en) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'Esta cuenta no está archivada.'
      });
    }

    const actualizado = await cliente.query(
      `
        UPDATE public.usuarios
        SET
          archivado_en = NULL,
          archivado_por = NULL,
          motivo_archivo = NULL,
          estado = 'Inactivo'
        WHERE id_usuario = $1
        RETURNING
          id_usuario,
          nombres,
          email,
          rol,
          estado,
          archivado_en
      `,
      [objetivoId]
    );

    await registrarAuditoria(cliente, {
      objetivo: objetivoId,
      actor: actorId,
      accion: 'restauracion',
      anterior: 'Archivado',
      nuevo: 'Inactivo',
      motivo:
        'Cuenta restaurada; requiere reactivación explícita'
    });

    await cliente.query('COMMIT');

    return res.json({
      mensaje:
        'Cuenta restaurada e inactiva. Puedes reactivarla si corresponde.',
      usuario: actualizado.rows[0]
    });

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    console.error(
      '[USUARIOS] Error restaurando:',
      error
    );

    return res.status(500).json({
      error: 'No se pudo restaurar la cuenta.'
    });

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 6. INICIO DE SESIÓN
// ==========================================

const loginUsuario = async (req, res) => {
  const { email, password } = req.body || {};
  const correo = normalizarCorreo(email);

  if (
    !correoValido(correo) ||
    typeof password !== 'string' ||
    !password
  ) {
    return res.status(400).json({
      error: 'Ingresa un correo y contraseña válidos.'
    });
  }

  try {
    const resultado = await db.query(
      `
        SELECT
          id_usuario,
          nombres,
          email,
          rol,
          estado,
          password_hash,
          archivado_en
        FROM public.usuarios
        WHERE LOWER(email) = $1
      `,
      [correo]
    );

    const usuario = resultado.rows[0];

    if (
      !usuario ||
      usuario.estado !== 'Activo' ||
      usuario.archivado_en
    ) {
      return res.status(401).json({
        error: 'Credenciales incorrectas o cuenta inactiva.'
      });
    }

    const coincide = await bcrypt.compare(
      password,
      usuario.password_hash
    );

    if (!coincide) {
      return res.status(401).json({
        error: 'Credenciales incorrectas.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET no configurado');
    }

    const token = jwt.sign(
      {
        id_usuario: usuario.id_usuario
      },
      process.env.JWT_SECRET,
      {
        algorithm: 'HS256',
        expiresIn: '2h'
      }
    );

    const {
      password_hash,
      archivado_en,
      ...usuarioSeguro
    } = usuario;

    res.set('Cache-Control', 'no-store');

    return res.json({
      mensaje: 'Autenticación exitosa',
      usuario: usuarioSeguro,
      token
    });

  } catch (error) {
    console.error(
      '[USUARIOS] Error de inicio de sesión:',
      error
    );

    return res.status(500).json({
      error: 'Error interno del servidor.'
    });
  }
};

// ==========================================
// 7. CREAR CUENTA DE APODERADO
// ==========================================

const crearCuentaApoderado = async (req, res) => {
  if (req.usuario?.rol !== 'Administrador') {
    return res.status(403).json({
      error:
        'Solo el Administrador puede crear cuentas de apoderados.'
    });
  }

  const { id_apoderado, correo, password } =
    req.body || {};

  const email = normalizarCorreo(correo);

  if (!idValido(id_apoderado)) {
    return res.status(400).json({
      error: 'Selecciona un apoderado válido.'
    });
  }

  if (!correoValido(email)) {
    return res.status(400).json({
      error: 'El correo electrónico no es válido.'
    });
  }

  if (!passwordValido(password)) {
    return res.status(400).json({
      error:
        'La contraseña debe tener al menos 12 caracteres y un máximo de 72 bytes.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();
    await cliente.query('BEGIN');

    // Impedir cuentas simultáneas del mismo apoderado.
    await cliente.query(
      `
        SELECT pg_advisory_xact_lock(
          72513,
          $1::integer
        )
      `,
      [Number(id_apoderado)]
    );

    await bloquearCorreo(cliente, email);

    const resultadoApoderado = await cliente.query(
      `
        SELECT
          id_apoderado,
          nombres,
          apellidos
        FROM public.apoderados
        WHERE id_apoderado = $1
      `,
      [Number(id_apoderado)]
    );

    if (!resultadoApoderado.rows.length) {
      await cliente.query('ROLLBACK');

      return res.status(404).json({
        error:
          'El apoderado no existe en la base de datos.'
      });
    }

    const cuentaExistente = await cliente.query(
      `
        SELECT id_usuario
        FROM public.cuentas_apoderado
        WHERE id_apoderado = $1
      `,
      [Number(id_apoderado)]
    );

    if (cuentaExistente.rows.length) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error:
          'Este apoderado ya tiene una cuenta registrada.'
      });
    }

    const correoExistente = await cliente.query(
      `
        SELECT id_usuario
        FROM public.usuarios
        WHERE LOWER(email) = $1
      `,
      [email]
    );

    if (correoExistente.rows.length) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error:
          'El correo electrónico ya está registrado.'
      });
    }

    const apoderado = resultadoApoderado.rows[0];

    const nombreCompleto = [
      apoderado.nombres,
      apoderado.apellidos
    ].filter(Boolean).join(' ').trim();

    const hash = await bcrypt.hash(password, 12);

    const nuevo = await cliente.query(
      `
        INSERT INTO public.usuarios (
          nombres,
          email,
          password_hash,
          rol,
          estado
        )
        VALUES ($1, $2, $3, 'Apoderado', 'Activo')
        RETURNING
          id_usuario,
          nombres,
          email,
          rol,
          estado
      `,
      [nombreCompleto, email, hash]
    );

    await cliente.query(
      `
        INSERT INTO public.cuentas_apoderado (
          id_usuario,
          id_apoderado
        )
        VALUES ($1, $2)
      `,
      [
        nuevo.rows[0].id_usuario,
        Number(id_apoderado)
      ]
    );

    await cliente.query('COMMIT');

    return res.status(201).json({
      mensaje:
        'Cuenta de apoderado creada correctamente.',
      usuario: nuevo.rows[0]
    });

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    return errorDeRegistro(res, error);

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// EXPORTACIONES
// ==========================================


// REGISTRO PÚBLICO DE APODERADOS
// No reemplaza la creación administrativa existente.

const registrarApoderado = async (req, res) => {
  const {
    nombres,
    apellidos,
    numero_documento,
    telefono,
    correo,
    password,
    confirmar_password,
    direccion
  } = req.body || {};

  const nombre = limpiar(nombres).replace(/\s+/g, ' ');
  const apellido = limpiar(apellidos).replace(/\s+/g, ' ');
  const dni = limpiar(numero_documento);
  const celular = limpiar(telefono);
  const email = normalizarCorreo(correo);
  const domicilio = limpiar(direccion);

  if (!nombrePersonaValido(nombre) || !nombrePersonaValido(apellido)) {
    return res.status(400).json({
      error: 'Los nombres y apellidos deben contener letras, no números ni símbolos.'
    });
  }

  if (!/^\d{8}$/.test(dni)) {
    return res.status(400).json({
      error: 'El DNI debe contener exactamente 8 dígitos.'
    });
  }

  if (!/^9\d{8}$/.test(celular)) {
    return res.status(400).json({
      error: 'Ingresa un número de celular válido.'
    });
  }

  if (!correoValido(email)) {
    return res.status(400).json({
      error: 'Ingresa un correo electrónico válido.'
    });
  }

  if (!claveSeguraRegistro(password)) {
    return res.status(400).json({
      error: 'La contraseña debe tener al menos 12 caracteres, una mayúscula, una minúscula, un número y un símbolo, sin superar 72 bytes.'
    });
  }

  if (password !== confirmar_password) {
    return res.status(400).json({
      error: 'Las contraseñas no coinciden.'
    });
  }

  if (domicilio.length > 250) {
    return res.status(400).json({
      error: 'La dirección es demasiado larga.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();
    await cliente.query('BEGIN');

    await bloquearCorreo(cliente, email);

    await cliente.query(
      `SELECT pg_advisory_xact_lock(
        72516, hashtext($1::text)
      )`,
      [dni]
    );

    const correoExistente = await cliente.query(
      `SELECT 1
       FROM public.usuarios
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [email]
    );

    if (correoExistente.rows.length) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'Este correo ya tiene una cuenta registrada.'
      });
    }

    const dniExistente = await cliente.query(
      `SELECT 1
       FROM public.apoderados
       WHERE numero_documento = $1
       LIMIT 1`,
      [dni]
    );

    if (dniExistente.rows.length) {
      await cliente.query('ROLLBACK');

      return res.status(409).json({
        error: 'Este DNI ya está registrado. Contacta con la institución para recuperar o vincular tu cuenta.'
      });
    }

    const hash = await bcrypt.hash(password, 12);

    const apoderado = await cliente.query(
      `INSERT INTO public.apoderados (
         nombres,
         apellidos,
         tipo_documento,
         numero_documento,
         telefono,
         correo,
         direccion
       )
       VALUES ($1, $2, 'DNI', $3, $4, $5, $6)
       RETURNING id_apoderado`,
      [
        nombre,
        apellido,
        dni,
        celular,
        email,
        domicilio || null
      ]
    );

    const usuario = await cliente.query(
      `INSERT INTO public.usuarios (
         nombres,
         email,
         password_hash,
         rol,
         estado
       )
       VALUES ($1, $2, $3, 'Apoderado', 'Activo')
       RETURNING
         id_usuario,
         nombres,
         email,
         rol,
         estado`,
      [
        `${nombre} ${apellido}`,
        email,
        hash
      ]
    );

    await cliente.query(
      `INSERT INTO public.cuentas_apoderado (
         id_usuario,
         id_apoderado
       )
       VALUES ($1, $2)`,
      [
        usuario.rows[0].id_usuario,
        apoderado.rows[0].id_apoderado
      ]
    );

    await cliente.query('COMMIT');

    res.set('Cache-Control', 'no-store');

    return res.status(201).json({
      mensaje: 'Cuenta creada correctamente. Ya puedes iniciar sesión.',
      usuario: usuario.rows[0]
    });

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    return errorDeRegistro(res, error);

  } finally {
    if (cliente) cliente.release();
  }
};


module.exports = {
  obtenerUsuarios,
  crearUsuario,
  cambiarEstadoUsuario,
  archivarUsuario,
  restaurarUsuario,
  loginUsuario,
  crearCuentaApoderado,
  registrarApoderado
};