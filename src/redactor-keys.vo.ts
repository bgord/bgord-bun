export class RedactorKeys {
  static readonly DEFAULT: ReadonlyArray<string> = [
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
    "x-api-key",
    "x-auth-token",
    "apikey",
    "token",
    "accesstoken",
    "refreshtoken",
    "idtoken",
    "password",
    "currentpassword",
    "newpassword",
    "passwordconfirmation",
    "clientsecret",
    "privatekey",
    "secret",
    "otp",
    "code",
  ];

  private readonly values: ReadonlySet<string>;

  constructor(keys?: ReadonlyArray<string>) {
    this.values = new Set(
      (keys?.length ? keys : RedactorKeys.DEFAULT).map((key) => RedactorKeys.normalize(key)),
    );
  }

  has(candidate: string): boolean {
    return this.values.has(RedactorKeys.normalize(candidate));
  }

  private static normalize(key: string): string {
    return key.toLowerCase().replaceAll(/[_-]/g, "");
  }
}
