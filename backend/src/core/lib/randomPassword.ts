// GERADOR DE SENHA ALEATÓRIA
// Usado quando o administrador pede "gerar senha aleatória" para um usuário.
//
import crypto from 'crypto';

// Exclui caracteres ambíguos (0/O, 1/l/I) para facilitar a digitação manual
const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

// Sorteia "length" caracteres (padrão: 10) do conjunto acima, de forma segura (crypto).
export function generateRandomPassword(length = 10): string {
  let password = '';
  for (let i = 0; i < length; i++) {
    password += CHARSET[crypto.randomInt(CHARSET.length)];
  }
  return password;
}
