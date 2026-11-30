
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const verificarToken = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [tipo, token] = authorization.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'Debes iniciar sesión.'
    });
  }

  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    const resultado = await db.query(
      `SELECT id_usuario, nombres, email, rol, estado
       FROM usuarios
       WHERE id_usuario = $1`,
      [datos.id_usuario]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({
        error: 'Usuario no encontrado.'
      });
    }

    const usuario = resultado.rows[0];

    if (usuario.estado !== 'Activo') {
      return res.status(403).json({
        error: 'La cuenta está inactiva.'
      });
    }

    req.usuario = usuario;
    next();

  } catch (error) {
    if (
      error.name === 'TokenExpiredError' ||
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        error: 'Sesión inválida o expirada.'
      });
    }

    console.error('Error de autenticación:', error);

    return res.status(500).json({
      error: 'Error al verificar la sesión.'
    });
  }
};

module.exports = verificarToken;
