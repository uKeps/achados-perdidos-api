import { createSecretKey } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';

// >> TOKEN: o JWT_SECRET vem do .env. Sem ele ninguém consegue gerar um token válido.
const segredo = createSecretKey(process.env.JWT_SECRET, 'utf-8');

// >> TOKEN: o sub é o UID do Firebase, assinado com HS256 e válido por 1 hora.
export async function criarToken(uid, email) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(uid)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(segredo);
}

// Confere a assinatura e a validade. Se o token foi alterado ou venceu, dá erro.
export async function abrirToken(token) {
  const resultado = await jwtVerify(token, segredo, { algorithms: ['HS256'] });
  return resultado.payload;
}
