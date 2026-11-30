
'use strict';

const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();

const usuarioController = require(
  '../controllers/usuarioController'
);

const recuperacionController = require(
  '../controllers/recuperacionController'
);

const verificarToken = require(
  '../middleware/authMiddleware'
);

const permitirRoles = require(
  '../middleware/roleMiddleware'
);

// ==========================================
// RUTAS PÚBLICAS
// ==========================================

router.post(
  '/login',
  usuarioController.loginUsuario
);

router.post(
  '/registro-apoderado',
  usuarioController.registrarApoderado
);

// ==========================================
// RECUPERACIÓN DE CONTRASEÑA
// ==========================================

const limiteRecuperacion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Demasiados intentos. Inténtalo más tarde.'
  }
});

router.post(
  '/recuperar-password',
  limiteRecuperacion,
  recuperacionController.solicitarRecuperacion
);

router.post(
  '/restablecer-password',
  limiteRecuperacion,
  recuperacionController.restablecerPassword
);

// ==========================================
// AUTENTICACIÓN ADMINISTRATIVA
// ==========================================

router.use(verificarToken);

router.use(
  permitirRoles('Administrador')
);

// ==========================================
// GESTIÓN DE CUENTAS
// ==========================================

router.post(
  '/apoderados',
  usuarioController.crearCuentaApoderado
);

router.get(
  '/',
  usuarioController.obtenerUsuarios
);

router.post(
  '/',
  usuarioController.crearUsuario
);

router.put(
  '/:id/estado',
  usuarioController.cambiarEstadoUsuario
);

router.put(
  '/:id/archivar',
  usuarioController.archivarUsuario
);

router.put(
  '/:id/restaurar',
  usuarioController.restaurarUsuario
);

module.exports = router;
