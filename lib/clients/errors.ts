// Errors name the env variable, never its value, and never carry URLs or headers.

export class MissingApiKeyError extends Error {
  readonly variable: string;
  constructor(variable: string) {
    super(`Missing API key: set ${variable} in the environment`);
    this.name = "MissingApiKeyError";
    this.variable = variable;
  }
}

export class ProviderHttpError extends Error {
  readonly provider: string;
  readonly status: number;
  constructor(provider: string, status: number) {
    super(`${provider} responded with HTTP ${status}`);
    this.name = "ProviderHttpError";
    this.provider = provider;
    this.status = status;
  }
}

export class ProviderShapeError extends Error {
  readonly provider: string;
  constructor(provider: string, detail: string) {
    super(`${provider} response did not match the expected shape: ${detail}`);
    this.name = "ProviderShapeError";
    this.provider = provider;
  }
}

/** A per-wallet call cap (the bake's budget) was spent. It must abort the wallet; no stage may swallow it. */
export class CapReachedError extends Error {
  readonly max: number;
  constructor(max: number) {
    super(`CoinGecko cap of ${max} calls reached for this wallet`);
    this.name = "CapReachedError";
    this.max = max;
  }
}
