import { CryptoAesGcm } from "./crypto-aes-gcm.service";
import type { CryptoKeyProviderPort } from "./crypto-key-provider.port";
import type { EncryptionKeyValueType } from "./encryption-key-value.vo";
import { EncryptionKey } from "./encryption-key.vo";

export class CryptoKeyProviderMemoryAdapter implements CryptoKeyProviderPort {
  constructor(private readonly ENCRYPTION_KEY_VALUE: EncryptionKeyValueType) {}

  async get(): Promise<CryptoKey> {
    return CryptoAesGcm.importKey(EncryptionKey.fromString(this.ENCRYPTION_KEY_VALUE));
  }
}
