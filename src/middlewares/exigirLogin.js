import { abrirToken } from '../utils/jwt.js';
import * as usuarioModel from '../models/usuarioModel.js';

// >> TOKEN: roda antes de toda rota protegida. Sem token, token alterado ou vencido dá 401.
export async function exigirLogin(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Token ausente' });
  }
  const token = authorization.split(' ')[1];

  let dadosDoToken;
  try {
    dadosDoToken = await abrirToken(token);
  } catch (erro) {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }

  // O token só diz QUEM é. O que a pessoa pode fazer (ex.: admin) vem sempre do banco.
  const usuario = await usuarioModel.buscarPorUid(dadosDoToken.sub);
  if (!usuario) {
    return res.status(401).json({ erro: 'Usuário não encontrado' });
  }

  // >> TOKEN: daqui pra frente todo mundo usa req.usuario pra saber quem tá pedindo.
  req.usuario = usuario;
  next();
}
