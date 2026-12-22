import { CryptoAesGcm } from "./crypto-aes-gcm.service";
import type { CryptoKeyProviderPort } from "./crypto-key-provider.port";
import { EncryptionKey } from "./encryption-key.vo";

export class CryptoKeyProviderNoopAdapter implements CryptoKeyProviderPort {
  async get(): Promise<CryptoKey> {
    return CryptoAesGcm.importKey(EncryptionKey.fromBytes(new Uint8Array(32)));
  }
}
