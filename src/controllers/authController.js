import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { firebaseAuth } from '../config/firebase.js';
import { criarToken } from '../utils/jwt.js';
import * as usuarioModel from '../models/usuarioModel.js';

export async function login(req, res) {
  const dados = req.body || {};
  if (!dados.email || !dados.senha) {
    return res.status(400).json({ erro: 'email e senha são obrigatórios' });
  }

  // >> LOGIN: quem confere o email e a senha é o Firebase (autenticação externa).
  let usuarioFirebase;
  try {
    const credencial = await signInWithEmailAndPassword(firebaseAuth, dados.email, dados.senha);
    usuarioFirebase = credencial.user;
  } catch (erro) {
    return res.status(401).json({ erro: 'Email ou senha inválidos' });
  }

  // >> SALVA NO BANCO: senha certa, então o usuário vai pra tabela usuarios.
  await usuarioModel.salvar(usuarioFirebase.uid, usuarioFirebase.email);

  // >> TOKEN: aqui nasce o nosso JWT, que o front manda em todas as outras requisições.
  const token = await criarToken(usuarioFirebase.uid, usuarioFirebase.email);
  res.json({ token });
}

export async function cadastrar(req, res) {
  const dados = req.body || {};
  if (!dados.email || !dados.senha) {
    return res.status(400).json({ erro: 'email e senha são obrigatórios' });
  }

  // >> CADASTRO: quem cria a conta e guarda a senha é o Firebase, nunca o nosso banco.
  let usuarioFirebase;
  try {
    const credencial = await createUserWithEmailAndPassword(firebaseAuth, dados.email, dados.senha);
    usuarioFirebase = credencial.user;
  } catch (erro) {
    if (erro.code === 'auth/email-already-in-use') {
      return res.status(409).json({ erro: 'Já existe uma conta com esse email' });
    }
    if (erro.code === 'auth/weak-password') {
      return res.status(400).json({ erro: 'A senha precisa ter pelo menos 6 caracteres' });
    }
    if (erro.code === 'auth/invalid-email') {
      return res.status(400).json({ erro: 'Email inválido' });
    }
    throw erro;
  }

  // Igual ao login: salva o usuário no nosso banco (sem admin) e já devolve o token.
  await usuarioModel.salvar(usuarioFirebase.uid, usuarioFirebase.email);

  const token = await criarToken(usuarioFirebase.uid, usuarioFirebase.email);
  res.status(201).json({ token });
}
