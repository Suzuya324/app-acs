// "Abrir com a digital": usa a biometria do próprio celular (WebAuthn, com a extensão PRF) para guardar o PIN
// embaralhado. A digital nunca sai do celular nem chega ao app: o sistema só devolve um segredo de 32 bytes
// quando a pessoa encosta o dedo. Com esse segredo o app desembaralha o PIN e abre o cofre como sempre.
// Fica desligado até o ACS ligar em Ajustes. Nada vai para a internet.
import { bytesAleatorios, cifrar, decifrar, deBase64, paraBase64, type Cifrado } from './cripto';

/** O que fica gravado no aparelho (fora do cofre, porque é usado para abrir o cofre). */
export interface InfoDigital {
  versao: 1;
  /** Id da credencial criada no celular (não é segredo). */
  credencial: string;
  /** Sal pedido ao celular a cada abertura (não é segredo). */
  sal: Uint8Array;
  /** O PIN, embaralhado com a chave que vem da digital. */
  pin: Cifrado;
}

const INFO_HKDF = new TextEncoder().encode('app-acs digital v1');

/** Chave AES-GCM feita do segredo que o celular devolve. */
async function chaveDoSegredo(segredo: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', segredo as BufferSource, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: INFO_HKDF },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function embaralharPin(pin: string, segredo: Uint8Array): Promise<Cifrado> {
  return cifrar(await chaveDoSegredo(segredo), pin);
}

/** Lança erro se o segredo não for o mesmo de quando o PIN foi guardado. */
export async function desembaralharPin(c: Cifrado, segredo: Uint8Array): Promise<string> {
  return decifrar<string>(await chaveDoSegredo(segredo), c);
}

/** O celular tem leitor de digital (ou rosto) que o navegador deixa usar? */
export async function celularTemDigital(): Promise<boolean> {
  try {
    return typeof PublicKeyCredential !== 'undefined' && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

export class SemPrf extends Error {
  constructor() {
    super('Este celular ou navegador ainda não tem o recurso que o app precisa para abrir com a digital.');
  }
}

type ResultadoPrf = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } };

/** Pede a digital e devolve o segredo da credencial (32 bytes). */
async function segredo(credencial: string, sal: Uint8Array): Promise<Uint8Array> {
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge: bytesAleatorios(32) as BufferSource,
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: deBase64(credencial) as BufferSource, transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60_000,
      extensions: { prf: { eval: { first: sal as BufferSource } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  const r = cred?.getClientExtensionResults() as ResultadoPrf | undefined;
  const first = r?.prf?.results?.first;
  if (!first) throw new SemPrf();
  return new Uint8Array(first);
}

/** Cadastra a digital deste celular para este app e guarda o PIN embaralhado. */
export async function cadastrarDigital(pin: string, nomeApp: string): Promise<InfoDigital> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: bytesAleatorios(32) as BufferSource,
      rp: { name: nomeApp, id: location.hostname },
      user: { id: bytesAleatorios(16) as BufferSource, name: 'ACS', displayName: 'ACS' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('Cadastro cancelado.');
  const r = cred.getClientExtensionResults() as ResultadoPrf;
  if (r.prf?.enabled === false) throw new SemPrf();
  const credencial = paraBase64(new Uint8Array(cred.rawId));
  const sal = bytesAleatorios(32);
  // O celular pede a digital de novo: é aí que vem o segredo.
  const s = await segredo(credencial, sal);
  return { versao: 1, credencial, sal, pin: await embaralharPin(pin, s) };
}

/** Pede a digital e devolve o PIN guardado. */
export async function pinPelaDigital(info: InfoDigital): Promise<string> {
  return desembaralharPin(info.pin, await segredo(info.credencial, info.sal));
}
