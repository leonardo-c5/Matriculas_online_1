
'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const db = require('../config/database');

const MENSAJE_NEUTRO =
  'Si existe una cuenta activa con ese correo, recibirás un enlace para restablecer tu contraseña.';

const normalizarCorreo = (valor) =>
  typeof valor === 'string'
    ? valor.trim().toLowerCase()
    : '';

const correoValido = (correo) =>
  correo.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

const passwordValido = (password) =>
  typeof password === 'string' &&
  password.length >= 12 &&
  Buffer.byteLength(password, 'utf8') <= 72 &&
  /\p{Lu}/u.test(password) &&
  /\p{Ll}/u.test(password) &&
  /[0-9]/.test(password) &&
  /[^\p{L}\p{N}\s]/u.test(password);

const crearHashToken = (token) =>
  crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

function respuestaNeutra(res) {
  res.set('Cache-Control', 'no-store');

  return res.json({
    mensaje: MENSAJE_NEUTRO
  });
}

function configurarSMTP() {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM,
    FRONTEND_URL
  } = process.env;

  if (
    !SMTP_HOST ||
    !SMTP_PORT ||
    !SMTP_USER ||
    !SMTP_PASS ||
    !SMTP_FROM ||
    !FRONTEND_URL
  ) {
    return null;
  }

  const puerto = Number(SMTP_PORT);

  if (
    !Number.isInteger(puerto) ||
    puerto < 1 ||
    puerto > 65535
  ) {
    return null;
  }

  let urlFrontend;

  try {
    urlFrontend = new URL(FRONTEND_URL);

    if (
      !['http:', 'https:'].includes(
        urlFrontend.protocol
      )
    ) {
      return null;
    }

    if (
      process.env.NODE_ENV === 'production' &&
      urlFrontend.protocol !== 'https:'
    ) {
      return null;
    }
  } catch {
    return null;
  }

  const transporte = nodemailer.createTransport({
    host: SMTP_HOST,
    port: puerto,
    secure: puerto === 465,
    requireTLS: puerto !== 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });

  return {
    transporte,
    remitente: SMTP_FROM,
    urlFrontend
  };
}

// ==========================================
// SOLICITAR RECUPERACIÓN
// ==========================================

const solicitarRecuperacion = async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const correo = normalizarCorreo(
    req.body?.email
  );

  if (!correoValido(correo)) {
    return res.status(400).json({
      error: 'Ingresa un correo electrónico válido.'
    });
  }

  const servicioCorreo = configurarSMTP();

  if (!servicioCorreo) {
    return res.status(503).json({
      error:
        'La recuperación por correo todavía no está configurada.'
    });
  }

  let cliente;
  let idTokenGuardado = null;

  try {
    const resultado = await db.query(
      `SELECT id_usuario, email
       FROM public.usuarios
       WHERE LOWER(email) = $1
         AND estado = 'Activo'
       LIMIT 1`,
      [correo]
    );

    // No revelar si una cuenta existe.
    if (!resultado.rows.length) {
      return respuestaNeutra(res);
    }

    const usuario = resultado.rows[0];

    cliente = await db.connect();

    await cliente.query('BEGIN');

    // Evita solicitudes simultáneas
    // de recuperación para el mismo usuario.
    await cliente.query(
      'SELECT pg_advisory_xact_lock(61501, $1)',
      [usuario.id_usuario]
    );

    const reciente = await cliente.query(
      `SELECT creado_en
       FROM public.tokens_recuperacion
       WHERE id_usuario = $1
       ORDER BY creado_en DESC
       LIMIT 1`,
      [usuario.id_usuario]
    );

    // Una solicitud nueva cada 60 segundos.
    if (
      reciente.rows.length &&
      Date.now() -
        new Date(reciente.rows[0].creado_en).getTime() <
        60000
    ) {
      await cliente.query('ROLLBACK');

      return respuestaNeutra(res);
    }

    const token = crypto
      .randomBytes(32)
      .toString('hex');

    const hash = crearHashToken(token);

    // Invalidar enlaces anteriores.
    await cliente.query(
      `UPDATE public.tokens_recuperacion
       SET usado_en = NOW()
       WHERE id_usuario = $1
         AND usado_en IS NULL`,
      [usuario.id_usuario]
    );

    const registro = await cliente.query(
      `INSERT INTO public.tokens_recuperacion
       (
         id_usuario,
         token_hash,
         vence_en
       )
       VALUES (
         $1,
         $2,
         NOW() + INTERVAL '15 minutes'
       )
       RETURNING id_token`,
      [usuario.id_usuario, hash]
    );

    idTokenGuardado = registro.rows[0].id_token;

    await cliente.query('COMMIT');

    cliente.release();
    cliente = null;

    const enlace = new URL(
      '/restablecer-password',
      servicioCorreo.urlFrontend
    );

    enlace.searchParams.set('token', token);

    try {
      await servicioCorreo.transporte.sendMail({
        from: servicioCorreo.remitente,
        to: usuario.email,
        subject:
          'Recuperación de acceso - Matrículas San Luis Gonzaga',
        text:
          'Recibimos una solicitud para recuperar tu cuenta.\n\n' +
          'Abre el siguiente enlace para crear una nueva contraseña:\n' +
          enlace.toString() +
          '\n\nEste enlace vence en 15 minutos y solo puede utilizarse una vez.\n\n' +
          'Si no solicitaste este cambio, ignora este correo.'
      });
    } catch (error) {
      // Invalidar el enlace si no se envió.
      await db.query(
        `UPDATE public.tokens_recuperacion
         SET usado_en = NOW()
         WHERE id_token = $1
           AND usado_en IS NULL`,
        [idTokenGuardado]
      ).catch(() => {});

      console.error(
        'Error al enviar recuperación:',
        error.code || 'SMTP'
      );
    }

    return respuestaNeutra(res);

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(() => {});
    }

    console.error(
      'Error solicitando recuperación:',
      error.code || 'SQL'
    );

    return res.status(500).json({
      error:
        'No se pudo procesar la solicitud. Intenta nuevamente.'
    });

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// RESTABLECER CONTRASEÑA
// ==========================================

const restablecerPassword = async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const {
    token,
    password,
    confirmar_password
  } = req.body || {};

  if (
    typeof token !== 'string' ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return res.status(400).json({
      error: 'El enlace de recuperación no es válido.'
    });
  }

  if (!passwordValido(password)) {
    return res.status(400).json({
      error:
        'La contraseña debe tener mínimo 12 caracteres, mayúscula, minúscula, número y símbolo.'
    });
  }

  if (password !== confirmar_password) {
    return res.status(400).json({
      error: 'Las contraseñas no coinciden.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const resultado = await cliente.query(
      `SELECT
         t.id_token,
         t.id_usuario,
         t.vence_en,
         t.usado_en,
         u.estado
       FROM public.tokens_recuperacion t
       JOIN public.usuarios u
         ON u.id_usuario = t.id_usuario
       WHERE t.token_hash = $1
       FOR UPDATE OF t`,
      [crearHashToken(token)]
    );

    const registro = resultado.rows[0];

    if (
      !registro ||
      registro.usado_en !== null ||
      new Date(registro.vence_en).getTime() <= Date.now() ||
      registro.estado !== 'Activo'
    ) {
      await cliente.query('ROLLBACK');

      return res.status(400).json({
        error:
          'El enlace venció o ya fue utilizado. Solicita uno nuevo.'
      });
    }

    const nuevoHash = await bcrypt.hash(
      password,
      12
    );

    await cliente.query(
      `UPDATE public.usuarios
       SET password_hash = $1
       WHERE id_usuario = $2`,
      [
        nuevoHash,
        registro.id_usuario
      ]
    );

    // Invalidar todos los enlaces pendientes.
    await cliente.query(
      `UPDATE public.tokens_recuperacion
       SET usado_en = NOW()
       WHERE id_usuario = $1
         AND usado_en IS NULL`,
      [registro.id_usuario]
    );

    await cliente.query('COMMIT');

    return res.json({
      mensaje:
        'Contraseña actualizada correctamente. Ya puedes iniciar sesión.'
    });

  } catch (error) {
    if (cliente) {
      await cliente.query('ROLLBACK').catch(() => {});
    }

    console.error(
      'Error restableciendo contraseña:',
      error.code || 'SQL'
    );

    return res.status(500).json({
      error: 'No se pudo cambiar la contraseña.'
    });

  } finally {
    if (cliente) cliente.release();
  }
};

module.exports = {
  solicitarRecuperacion,
  restablecerPassword
};
