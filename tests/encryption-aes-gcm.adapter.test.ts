import { describe, expect, spyOn, test } from "bun:test";
import * as tools from "@bgord/tools";
import { AtomicFileWriterNoopAdapter } from "../src/atomic-file-writer-noop.adapter";
import { CryptoKeyProviderNoopAdapter } from "../src/crypto-key-provider-noop.adapter";
import { EncryptionAesGcmAdapter } from "../src/encryption-aes-gcm.adapter";
import { EncryptionIV } from "../src/encryption-iv.vo";
import { FileInspectionNoopAdapter } from "../src/file-inspection-noop.adapter";
import { FileReaderRawNoopAdapter } from "../src/file-reader-raw-noop.adapter";
import * as mocks from "./mocks";

const iv = new Uint8Array(Array.from({ length: 12 }, (_, i) => i + 1));

const plaintext = new Uint8Array([10, 20, 30, 40, 50]);
const ciphertext = new Uint8Array([201, 202, 203, 204, 205, 206]);

const encryptedFileBytes = new Uint8Array(iv.length + ciphertext.length);
encryptedFileBytes.set(iv, 0);
encryptedFileBytes.set(ciphertext, iv.length);

const recipe = {
  input: tools.FilePathAbsolute.fromString("/tmp/in.bin"),
  output: tools.FilePathAbsolute.fromString("/tmp/out.bin"),
};

const AtomicFileWriter = new AtomicFileWriterNoopAdapter();
const FileReaderRaw = new FileReaderRawNoopAdapter(plaintext.buffer);
const FileInspection = new FileInspectionNoopAdapter({ exists: true });
const CryptoKeyProvider = new CryptoKeyProviderNoopAdapter();
const deps = { CryptoKeyProvider, FileInspection, FileReaderRaw, AtomicFileWriter };

const adapter = new EncryptionAesGcmAdapter(deps);

describe("EncryptionAesGcmAdapter", () => {
  test("encrypt", async () => {
    using _encryptionIvGenerate = spyOn(EncryptionIV, "generate").mockReturnValue(iv);
    using _cryptoSubtleEncrypt = spyOn(crypto.subtle, "encrypt").mockResolvedValue(ciphertext.buffer);
    using atomicFileWriterWrite = spyOn(AtomicFileWriter, "write");

    expect(await adapter.encrypt(recipe)).toEqual(recipe.output);
    expect(atomicFileWriterWrite.mock.calls[0]?.[1]).toEqual(encryptedFileBytes);
  });

  test("encrypt - failure - missing file", async () => {
    using _ = spyOn(EncryptionIV, "generate").mockReturnValue(iv);
    const FileInspection = new FileInspectionNoopAdapter({ exists: false });
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.encrypt(recipe)).toThrow("encryption.aes.gcm.adapter.missing.file");
  });

  test("encrypt - failure - read file", async () => {
    using _ = spyOn(EncryptionIV, "generate").mockReturnValue(iv);
    const FileInspection = new FileInspectionNoopAdapter({ exists: true });
    using _fileInspectionExists = spyOn(FileInspection, "exists").mockImplementation(
      mocks.throwIntentionalErrorAsync,
    );
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.encrypt(recipe)).toThrow(mocks.IntentionalError);
  });

  test("encrypt - failure - write error", async () => {
    using _encryptionIvGenerate = spyOn(EncryptionIV, "generate").mockReturnValue(iv);
    using _cryptoSubtleEncrypt = spyOn(crypto.subtle, "encrypt").mockResolvedValue(ciphertext.buffer);
    using _atomicFileWriterWrite = spyOn(AtomicFileWriter, "write").mockImplementation(
      mocks.throwIntentionalErrorAsync,
    );

    await expect(async () => adapter.encrypt(recipe)).toThrow(mocks.IntentionalError);
  });

  test("decrypt", async () => {
    using _ = spyOn(crypto.subtle, "decrypt").mockResolvedValue(plaintext.buffer);
    const FileReaderRaw = new FileReaderRawNoopAdapter(encryptedFileBytes.buffer);
    using atomicFileWriterWrite = spyOn(AtomicFileWriter, "write");

    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    expect(await adapter.decrypt(recipe)).toEqual(recipe.output);
    // @ts-expect-error Coercion
    expect(new Uint8Array(atomicFileWriterWrite.mock.calls[0]?.[1])).toEqual(plaintext);
  });

  test("decrypt - failure - invalid payload", async () => {
    const FileReaderRaw = new FileReaderRawNoopAdapter(new Uint8Array(EncryptionIV.LENGTH).buffer);
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.decrypt(recipe)).toThrow("aes.gcm.crypto.invalid.payload");
  });

  test("decrypt - failure - missing file", async () => {
    const FileInspection = new FileInspectionNoopAdapter({ exists: false });
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.decrypt(recipe)).toThrow("encryption.aes.gcm.adapter.missing.file");
  });

  test("decrypt - failure - read error", async () => {
    const FileInspection = new FileInspectionNoopAdapter({ exists: true });
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });
    using _ = spyOn(FileInspection, "exists").mockImplementation(mocks.throwIntentionalErrorAsync);

    await expect(async () => adapter.decrypt(recipe)).toThrow(mocks.IntentionalError);
  });

  test("decrypt - failure - write error", async () => {
    using _ = spyOn(crypto.subtle, "decrypt").mockResolvedValue(plaintext.buffer);
    const FileReaderRaw = new FileReaderRawNoopAdapter(encryptedFileBytes.buffer);
    using _atomicFileWriterWrite = spyOn(AtomicFileWriter, "write").mockImplementation(
      mocks.throwIntentionalErrorAsync,
    );

    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.decrypt(recipe)).toThrow(mocks.IntentionalError);
  });

  test("view", async () => {
    using _ = spyOn(crypto.subtle, "decrypt").mockResolvedValue(plaintext.buffer);
    const FileReaderRaw = new FileReaderRawNoopAdapter(encryptedFileBytes.buffer);
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    expect(await adapter.view(recipe.input)).toEqual(plaintext.buffer);
  });

  test("view - failure - invalid payload", async () => {
    const FileReaderRaw = new FileReaderRawNoopAdapter(new Uint8Array(EncryptionIV.LENGTH).buffer);
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.view(recipe.input)).toThrow("aes.gcm.crypto.invalid.payload");
  });

  test("view - failure - missing file", async () => {
    const FileInspection = new FileInspectionNoopAdapter({ exists: false });
    const adapter = new EncryptionAesGcmAdapter({
      CryptoKeyProvider,
      FileInspection,
      FileReaderRaw,
      AtomicFileWriter,
    });

    await expect(async () => adapter.view(recipe.input)).toThrow("encryption.aes.gcm.adapter.missing.file");
  });
});
