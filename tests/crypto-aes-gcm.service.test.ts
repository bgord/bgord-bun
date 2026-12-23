import { describe, expect, spyOn, test } from "bun:test";
import { CryptoAesGcm } from "../src/crypto-aes-gcm.service";
import { EncryptionIV } from "../src/encryption-iv.vo";
import { EncryptionKey } from "../src/encryption-key.vo";

const cryptoKey = {} as CryptoKey;

const iv = new Uint8Array(Array.from({ length: 12 }, (_, index) => index + 1));

const plaintext = new Uint8Array([10, 20, 30, 40, 50]);
const ciphertext = new Uint8Array([201, 202, 203, 204, 205, 206]);

const encryptedBytes = new Uint8Array(iv.length + ciphertext.length);
encryptedBytes.set(iv, 0);
encryptedBytes.set(ciphertext, iv.length);

describe("AesGcmCrypto", () => {
  test("importKey", async () => {
    const result = await CryptoAesGcm.importKey(EncryptionKey.fromBytes(new Uint8Array(32)));

    expect({
      type: result.type,
      algorithm: result.algorithm as AesKeyAlgorithm,
      usages: result.usages,
      extractable: result.extractable,
    }).toEqual({
      type: "secret",
      algorithm: { name: "AES-GCM", length: 256 },
      usages: ["encrypt", "decrypt"],
      extractable: false,
    });
  });

  test("encrypt", async () => {
    using cryptoSubtleEncrypt = spyOn(crypto.subtle, "encrypt").mockResolvedValue(ciphertext.buffer);

    const result = await CryptoAesGcm.encrypt(cryptoKey, plaintext.buffer, iv);

    expect(result).toEqual(encryptedBytes);
    expect(cryptoSubtleEncrypt).toHaveBeenCalledWith(
      { name: "AES-GCM", iv: expect.any(Uint8Array) },
      cryptoKey,
      plaintext.buffer,
    );
  });

  test("decrypt", async () => {
    using cryptoSubtleDecrypt = spyOn(crypto.subtle, "decrypt").mockResolvedValue(plaintext.buffer);

    const result = await CryptoAesGcm.decrypt(cryptoKey, encryptedBytes);

    expect(new Uint8Array(result)).toEqual(plaintext);
    expect(cryptoSubtleDecrypt).toHaveBeenCalledWith(
      { name: "AES-GCM", iv: expect.any(Uint8Array) },
      cryptoKey,
      expect.any(Uint8Array),
    );
  });

  test("decrypt - invalid payload", async () => {
    await expect(async () => CryptoAesGcm.decrypt(cryptoKey, new Uint8Array(EncryptionIV.LENGTH))).toThrow(
      "aes.gcm.crypto.invalid.payload",
    );
  });

  test("decrypt - minimum valid payload", async () => {
    using _ = spyOn(crypto.subtle, "decrypt").mockResolvedValue(new ArrayBuffer(1));

    await expect(async () =>
      CryptoAesGcm.decrypt(cryptoKey, new Uint8Array(EncryptionIV.LENGTH + 1)),
    ).not.toThrow();
  });
});
