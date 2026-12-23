import { expect } from "bun:test";
import type os from "node:os";
import * as tools from "@bgord/tools";
import * as v from "valibot";
import { AbVariantName } from "../src/ab-variant-name.vo";
import { AbVariantWeight } from "../src/ab-variant-weight.vo";
import { AbVariant } from "../src/ab-variant.vo";
import { AbVariants } from "../src/ab-variants.vo";
import { AlertMessage } from "../src/alert-message.vo";
import { ClientIp } from "../src/client-ip.vo";
import { ClientUserAgent } from "../src/client-user-agent.vo";
import { Client } from "../src/client.vo";
import type { ClockPort } from "../src/clock.port";
import { CommitSha } from "../src/commit-sha.vo";
import { CorrelationId } from "../src/correlation-id.vo";
import { CronExpressionSchedules } from "../src/cron-expression.vo";
import type { EventLogEntry } from "../src/event-log-reader.port";
import { EventStream, type EventStreamType } from "../src/event-stream.vo";
import { EventValidatorRegistryAdapter } from "../src/event-validator-registry.adapter";
import type { GenericEventSerialized } from "../src/event.types";
import { HashValue } from "../src/hash-value.vo";
import { Hash } from "../src/hash.vo";
import { Hostname } from "../src/hostname.vo";
import { Invariant, InvariantFailureKind } from "../src/invariant.service";
import { JobEnvelopeSchema } from "../src/job-envelope";
import { Languages } from "../src/languages.vo";
import { type LoggerEntry, LogLevelEnum } from "../src/logger.port";
import { MailerContentHtml } from "../src/mailer-content-html.vo";
import { MailerSubject } from "../src/mailer-subject.vo";
import { MailerTemplate } from "../src/mailer-template.vo";
import type * as Auth from "../src/modules/auth";
import type * as History from "../src/modules/history";
import type * as Preferences from "../src/modules/preferences";
import * as System from "../src/modules/system";
import { SEND_EMAIL_JOB, type SendEmailJobType } from "../src/modules/system/jobs";
import { NodeEnvironmentEnum } from "../src/node-env.vo";
import { NonceValue } from "../src/nonce-value.vo";
import {
  PrerequisiteVerification,
  type PrerequisiteVerificationResult,
  type PrerequisiteVerifierPort,
} from "../src/prerequisite-verifier.port";
import { Prerequisite } from "../src/prerequisite.vo";
import { SecurityCountermeasureName } from "../src/security-countermeasure-name.vo";
import { UUID, type UUIDType } from "../src/uuid.vo";

export const correlationId = v.parse(CorrelationId, "00000000-0000-0000-0000-000000000000");
export const anotherCorrelationId = v.parse(CorrelationId, "22222222-2222-4222-8222-222222222222");
export const revision = v.parse(tools.RevisionValue, 0);
export const stream = v.parse(EventStream, "stream");

export const userId = v.parse(UUID, "00000000-0000-0000-0000-000000000000");
export const anotherUserId = v.parse(UUID, "22222222-2222-4222-8222-222222222222");

export const firstId = v.parse(UUID, "11111111-1111-4111-8111-111111111111");
export const secondId = v.parse(UUID, "33333333-3333-4333-8333-333333333333");
export const thirdId = v.parse(UUID, "44444444-4444-4444-8444-444444444444");

export const nonce = v.parse(NonceValue, "00000000000000000000000000000000");

export const SupportedLanguages = ["en", "pl"] as const;
export const languages = new Languages(SupportedLanguages, "en");

export type Config = { Variables: { user: { id: string | undefined } } };

export function stringToStream(string: string): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(string));
      controller.close();
    },
  });
}

export const hostname = v.parse(Hostname, "api.example.com");

export const IntentionalCause = "intentional.cause" as const;
export const IntentionalError = "intentional.error" as const;
export const throwIntentionalError = () => {
  throw new Error(IntentionalError);
};
export const throwIntentionalErrorAsync = async () => {
  throw new Error(IntentionalError);
};

export const IntentionalErrorNormalized = {
  cause: undefined,
  message: IntentionalError,
  name: "Error",
  stack: expect.any(String),
};

export const ip = "127.0.0.1";
export const ua = "firefox";
export const client = Client.fromParts(ip, ua);
export const clientEmpty = Client.fromParts(undefined, undefined);

export const connInfo = { server: { requestIP: () => ({ address: ip }) } };

export const anotherIp = "10.0.0.1";

export const anotherConnInfo = { server: { requestIP: () => ({ address: anotherIp }) } };

export const connInfoMissing = { server: { requestIP: () => null } };

export const connInfoInvalid = { server: { requestIP: () => ({ address: "not-an-ip" }) } };

// Tue Nov 14 2023 22:13:20 GMT+0000
export const TIME_ZERO = tools.Timestamp.fromNumber(1700000000000);

export const TIME_ZERO_PLAIN_DATE_TIME = "2023-11-14T22:13:20.000Z";
export const TIME_ZERO_PLAIN_DATE_TIME_SHORT = "2023-11-14T22:13:20Z";

export const SHA = CommitSha.fromString("a".repeat(40));

export class PrerequisiteVerifierPass implements PrerequisiteVerifierPort {
  async verify(): Promise<PrerequisiteVerificationResult> {
    return PrerequisiteVerification.success;
  }

  get kind() {
    return "test";
  }
}
export const PrerequisiteOk = new Prerequisite("ok", new PrerequisiteVerifierPass());

export class PrerequisiteVerifierFail implements PrerequisiteVerifierPort {
  async verify(): Promise<PrerequisiteVerificationResult> {
    return PrerequisiteVerification.failure(IntentionalError);
  }

  get kind() {
    return "test";
  }
}
export const PrerequisiteFail = new Prerequisite("fail", new PrerequisiteVerifierFail());

export class PrerequisiteVerifierUndetermined implements PrerequisiteVerifierPort {
  async verify(): Promise<PrerequisiteVerificationResult> {
    return PrerequisiteVerification.undetermined;
  }

  get kind() {
    return "test";
  }
}
export const PrerequisiteUndetermined = new Prerequisite(
  "undetermined",
  new PrerequisiteVerifierUndetermined(),
);

export class PrerequisiteVerifierFailThenPass implements PrerequisiteVerifierPort {
  private calls = 1;

  async verify(): Promise<PrerequisiteVerificationResult> {
    if (this.calls < 3) {
      this.calls++;
      return PrerequisiteVerification.failure(IntentionalError);
    }
    return PrerequisiteVerification.success;
  }

  get kind() {
    return "test";
  }
}

class PrerequisiteVerifierFailWithStack implements PrerequisiteVerifierPort {
  async verify(): Promise<PrerequisiteVerificationResult> {
    return PrerequisiteVerification.failure(new Error(IntentionalError));
  }

  get kind() {
    return "test";
  }
}
export const PrerequisiteFailWithStack = new Prerequisite(
  "fail-with-stack",
  new PrerequisiteVerifierFailWithStack(),
);

export const hashValue = v.parse(
  HashValue,
  "0000000000000000000000000000000000000000000000000000000000000000",
);
export const hash = Hash.fromValue(hashValue);

export const rawHello = new TextEncoder().encode("hello").buffer;
export const rawAbc = new TextEncoder().encode("abc").buffer;
export const rawBinary = new Uint8Array([0xff, 0x41]).buffer;

export const GenericHourHasPassedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, "passage_of_time"),
  version: 1,
  commit: SHA.value,
  name: "HOUR_HAS_PASSED_EVENT",
  payload: { timestamp: TIME_ZERO.ms },
} satisfies System.Events.HourHasPassedEventType;

export const GenericMinuteHasPassedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, "passage_of_time"),
  version: 1,
  commit: SHA.value,
  name: "MINUTE_HAS_PASSED_EVENT",
  payload: { timestamp: TIME_ZERO.ms },
} satisfies System.Events.MinuteHasPassedEventType;

export const GenericHourHasPassedEventSerialized = {
  ...GenericHourHasPassedEvent,
  payload: JSON.stringify(GenericHourHasPassedEvent.payload),
} satisfies GenericEventSerialized;

export const GenericMinuteHasPassedEventSerialized = {
  ...GenericMinuteHasPassedEvent,
  payload: JSON.stringify(GenericMinuteHasPassedEvent.payload),
} satisfies GenericEventSerialized;

export const GenericHourHasPassedEventLogEntry = {
  ...GenericHourHasPassedEventSerialized,
  position: 1,
} satisfies EventLogEntry;

export const GenericMinuteHasPassedEventLogEntry = {
  ...GenericMinuteHasPassedEventSerialized,
  position: 2,
} satisfies EventLogEntry;

export const transaction = async (fn: () => Promise<void>): Promise<void> => fn();

export const GenericSecurityViolationDetectedBanDenyEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, "security"),
  version: 1,
  commit: SHA.value,
  name: "SECURITY_VIOLATION_DETECTED_EVENT",
  payload: {
    rule: expect.any(String),
    client: { ip: v.parse(ClientIp, ip), ua: v.parse(ClientUserAgent, ua) },
    userId: undefined,
    countermeasure: v.parse(SecurityCountermeasureName, "ban"),
    action: "deny",
  },
} satisfies System.Events.SecurityViolationDetectedEventType;

export const GenericSecurityViolationDetectedBanDenyWithoutContextEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, "security"),
  version: 1,
  commit: SHA.value,
  name: "SECURITY_VIOLATION_DETECTED_EVENT",
  payload: {
    rule: expect.any(String),
    client: { ip: undefined, ua: undefined },
    userId: undefined,
    countermeasure: v.parse(SecurityCountermeasureName, "ban"),
    action: "deny",
  },
} satisfies System.Events.SecurityViolationDetectedEventType;

export const GenericUserLanguageSetEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `preferences_${correlationId}`),
  version: 1,
  commit: SHA.value,
  name: "USER_LANGUAGE_SET_EVENT",
  payload: { userId, language: languages.supported.pl },
} satisfies Preferences.Events.UserLanguageSetEventType;

export const GenericAccountCreatedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `account_${userId}`),
  version: 1,
  commit: SHA.value,
  name: "ACCOUNT_CREATED_EVENT",
  payload: { userId, timestamp: TIME_ZERO.ms },
} satisfies Auth.Events.AccountCreatedEventType;

export const GenericSetUserLanguageCommand = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  name: "SET_USER_LANGUAGE_COMMAND",
  payload: { userId, language: languages.supported.pl },
} satisfies Preferences.Commands.SetUserLanguageCommandType;

export const NotificationPreference = {
  key: "notification",
  field: "notification",
  schema: v.picklist(["on", "off"], "notification.invalid"),
  default: "on",
} as const satisfies Preferences.VO.PreferenceDefinitionType;

export const EmailPreference = {
  key: "email",
  field: "email",
  schema: v.pipe(v.string("email.invalid"), v.email("email.invalid")),
  default: null,
} as const satisfies Preferences.VO.PreferenceDefinitionType;

export const PreferenceReader = {
  get: async (_userId: UUIDType, _key: string): Promise<string | null> => null,
} satisfies Preferences.Ports.PreferenceReaderPort;

export const PreferenceWriter = {
  set: async (_input: Preferences.Ports.PreferenceWriterInput<string>): Promise<void> => {},
} satisfies Preferences.Ports.PreferenceWriterPort;

export const GenericSetPreferenceCommand = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  name: "SET_PREFERENCE_COMMAND",
  payload: { userId, preference: "notification", value: "off" },
} satisfies Preferences.Commands.SetPreferenceCommandType;

export const GenericPreferenceSetEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `preferences_${userId}`),
  version: 1,
  commit: SHA.value,
  name: "PREFERENCE_SET_EVENT",
  payload: { userId, preference: "notification", value: "off" },
} satisfies Preferences.Events.PreferenceSetEventType;

export const GenericAccountDeletedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `account_${userId}`),
  version: 1,
  commit: SHA.value,
  name: "ACCOUNT_DELETED_EVENT",
  payload: { userId, timestamp: TIME_ZERO.ms },
} satisfies Auth.Events.AccountDeletedEventType;

export const ProfileAvatar = {
  MaxSide: v.parse(tools.ImageWidth, 4000),
  MaxSize: tools.Size.fromMB(10),
  MimeRegistry: new tools.MimeRegistry([tools.Mimes.png, tools.Mimes.jpg, tools.Mimes.webp]),
  Side: v.parse(tools.ImageWidth, 256),
  key: (userId: UUIDType) => v.parse(tools.ObjectKey, `users/${userId}/avatar.webp`),
} satisfies Preferences.VO.ProfileAvatarType;

export const profileAvatarObjectKey = v.parse(tools.ObjectKey, `users/${userId}/avatar.webp`);

export const temporaryDirectory = v.parse(tools.DirectoryPathAbsoluteSchema, "/tmp/profile-avatars");

export const png = new File([new Uint8Array([1, 2, 3])], "avatar.png", { type: "image/png" });

export const GenericUpdateProfileAvatarCommand = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  name: "UPDATE_PROFILE_AVATAR_COMMAND",
  payload: { userId, absoluteFilePath: `/tmp/profile-avatars/${userId}.png` },
} satisfies Preferences.Commands.UpdateProfileAvatarCommandType;

export const GenericRemoveProfileAvatarCommand = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  name: "REMOVE_PROFILE_AVATAR_COMMAND",
  payload: { userId },
} satisfies Preferences.Commands.RemoveProfileAvatarCommandType;

export const GenericProfileAvatarUpdatedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `preferences_${userId}`),
  version: 1,
  commit: SHA.value,
  name: "PROFILE_AVATAR_UPDATED_EVENT",
  payload: { userId, key: profileAvatarObjectKey, etag: hashValue },
} satisfies Preferences.Events.ProfileAvatarUpdatedEventType;

export const GenericProfileAvatarRemovedEvent = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  stream: v.parse(EventStream, `preferences_${userId}`),
  version: 1,
  commit: SHA.value,
  name: "PROFILE_AVATAR_REMOVED_EVENT",
  payload: { userId },
} satisfies Preferences.Events.ProfileAvatarRemovedEventType;

export const profileAvatarHead = {
  exists: true,
  etag: hash,
  size: tools.Size.fromBytes(3),
  lastModified: TIME_ZERO,
  mime: tools.Mimes.webp.mime,
} as const;

export async function tick() {
  await Promise.resolve();
}

export async function turn() {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

export const user = {
  id: userId,
  // eslint-disable-next-line no-restricted-globals
  createdAt: new Date(),
  // eslint-disable-next-line no-restricted-globals
  updatedAt: new Date(),
  email: "a@b.c",
  emailVerified: true,
  name: "User",
  image: null,
};

export const session = {
  id: "session-1",
  // eslint-disable-next-line no-restricted-globals
  createdAt: new Date(),
  // eslint-disable-next-line no-restricted-globals
  updatedAt: new Date(),
  userId: "user-1",
  // eslint-disable-next-line no-restricted-globals
  expiresAt: new Date(),
  token: "token",
  ipAddress: null,
  userAgent: null,
};

export type MessageType = { name: "TEST_MESSAGE" };
export const message = { name: "TEST_MESSAGE" } as const;
export type AnotherMessageType = { name: "ANOTHER_MESSAGE" };
export const anotherMessage = { name: "ANOTHER_MESSAGE" } as const;

export const asyncSchema = {
  "~standard": {
    version: 1 as const,
    vendor: "test",
    validate: () => Promise.resolve({ value: { APP_NAME: "MyApp" } }),
  },
};

export function asyncSchemaCreator<T>(result: T) {
  return { "~standard": { version: 1 as const, vendor: "test", validate: () => Promise.resolve(result) } };
}

const mailer = {
  config: {
    from: v.parse(tools.Email, "sender@example.com"),
    to: v.parse(tools.Email, "recipient@example.com"),
  },
  message: {
    subject: v.parse(MailerSubject, "Test Email"),
    html: v.parse(MailerContentHtml, "This is a test email."),
  },
};

export const template = new MailerTemplate(mailer.config, mailer.message);

export const sms = new tools.SmsMessage(
  v.parse(tools.TelephoneNumber, "+12125551234"),
  v.parse(tools.SmsBody, "Your OTP is 123456"),
);

export const alert = new AlertMessage("Payment failed");
export const alertWithError = new AlertMessage("Payment failed", new Error(IntentionalError));
export const apiKey = v.parse(tools.ApiKey, "a".repeat(64));

export const osHostname = "server";
export const osCpus: Array<os.CpuInfo> = [
  { model: "cpu", speed: 1, times: { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 } },
];
export const memoryConsumption = {
  total: tools.Size.fromMB(3),
  heap: { used: tools.Size.fromMB(1), total: tools.Size.fromMB(2) },
};
export const cpuConsumption = { user: tools.Duration.Ms(1200), system: tools.Duration.Ms(300) };
export const uptime = { duration: tools.Duration.Seconds(5), formatted: "5 seconds ago" };
export const eventLoopLag = {
  p50: tools.Duration.Ms(1),
  p95: tools.Duration.Ms(5),
  p99: tools.Duration.Ms(9),
};
export const inFlightRequests = tools.Int.of(3);
export const runtimeStats = {
  uptime,
  memory: memoryConsumption,
  cpu: { time: cpuConsumption },
  eventLoop: { lag: eventLoopLag },
  inFlight: inFlightRequests,
};

export const version = "v1.2.3";
export const buildInfo = {
  version: v.parse(tools.PackageVersionSchema, version),
  timestamp: TIME_ZERO.ms,
  sha: SHA.value,
  sizes: {
    server: tools.Size.fromBytes(0).toBytes(),
    web: { js: tools.Size.fromBytes(0).toBytes(), css: tools.Size.fromBytes(0).toBytes() },
  },
};

export const task = { label: "cron", cron: CronExpressionSchedules.EVERY_HOUR, handler: async () => {} };

export const SEND_SMS_JOB = "GENERIC_SEND_SMS_JOB";

export const SendSmsJobSchema = v.object({
  ...JobEnvelopeSchema,
  name: v.literal(SEND_SMS_JOB),
  payload: v.object({ to: v.string() }),
});

export type SendSmsJobType = v.InferOutput<typeof SendSmsJobSchema>;

export const GenericSendEmailJob = {
  id: correlationId,
  correlationId,
  createdAt: TIME_ZERO.ms,
  name: SEND_EMAIL_JOB,
  revision,
  payload: {
    to: mailer.config.to,
    from: mailer.config.from,
    subject: mailer.message.subject,
    html: mailer.message.html,
  },
} satisfies SendEmailJobType;

export const GenericSendEmailJobSerialized = {
  ...GenericSendEmailJob,
  payload: JSON.stringify(GenericSendEmailJob.payload),
};

export const InvalidSendEmailJobSerialized = {
  ...GenericSendEmailJob,
  id: firstId,
  payload: JSON.stringify({ ...GenericSendEmailJob.payload, to: "not-an-email" }),
};

export const MalformedSendEmailJobSerialized = { ...GenericSendEmailJob, id: secondId, payload: "{" };

export const cleanFile = new Uint8Array([1, 2, 3]);
export const virusFile = new Uint8Array([0x45]);

export const asyncNoop = async () => {};

export const PNG_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

class SampleInvariantError extends Error {}

export class SampleInvariant extends Invariant<{ threshold: number }> {
  passes(config: { threshold: number }) {
    return config.threshold <= 10;
  }
  error = SampleInvariantError;
  // fallow-ignore-next-line unused-class-member
  kind = InvariantFailureKind.precondition;
  message = "SampleInvariant failed";
}

export class SampleAggregate {
  static readonly registry = new EventValidatorRegistryAdapter<System.Events.HourHasPassedEventType>({
    [System.Events.HOUR_HAS_PASSED_EVENT]: System.Events.HourHasPassedEvent,
  });

  private readonly pending: Array<System.Events.HourHasPassedEventType> = [];

  private constructor(
    readonly id: UUIDType,
    readonly history: ReadonlyArray<System.Events.HourHasPassedEventType>,
    readonly deps: { Clock: ClockPort },
  ) {}

  static build(
    id: UUIDType,
    events: ReadonlyArray<System.Events.HourHasPassedEventType>,
    deps: { Clock: ClockPort },
  ): SampleAggregate {
    if (events.length === 0) throw new Error("sample.aggregate.missing");

    return new SampleAggregate(id, events, deps);
  }

  static getStream(id: UUIDType): EventStreamType {
    return v.parse(EventStream, `sample_${id}`);
  }

  // fallow-ignore-next-line unused-class-member
  record(event: System.Events.HourHasPassedEventType): void {
    this.pending.push(event);
  }

  // fallow-ignore-next-line unused-class-member
  pullEvents(): ReadonlyArray<System.Events.HourHasPassedEventType> {
    return this.pending.splice(0);
  }
}

export const tlsSocket: any = {
  authorized: true,
  once() {},
  destroy() {},
  getPeerCertificate() {},
};

export const GenericLogEntryInfo = {
  app: "woodchopper",
  component: "infra",
  environment: NodeEnvironmentEnum.local,
  level: LogLevelEnum.info,
  message: "message",
  operation: "test",
  timestamp: TIME_ZERO_PLAIN_DATE_TIME,
} satisfies LoggerEntry;

export const GenericLogEntryWarn = { ...GenericLogEntryInfo, level: LogLevelEnum.warn } satisfies LoggerEntry;

export const GenericLogEntryError = {
  ...GenericLogEntryInfo,
  level: LogLevelEnum.error,
} satisfies LoggerEntry;

export const HistoryProjection: History.Ports.HistoryProjectionPort = {
  append: async () => {},
  clear: async () => {},
};

export const controlVariant = new AbVariant({
  name: v.parse(AbVariantName, "control"),
  weight: v.parse(AbVariantWeight, 50),
});

export const treatmentVariant = new AbVariant({
  name: v.parse(AbVariantName, "treatment"),
  weight: v.parse(AbVariantWeight, 50),
});

export const abVariants = new AbVariants([controlVariant, treatmentVariant]);
