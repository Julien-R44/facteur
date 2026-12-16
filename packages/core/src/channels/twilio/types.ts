/**
 * Authenticate with the account Auth Token
 */
export interface TwilioAuthTokenCredentials {
  /**
   * Twilio Auth Token
   */
  authToken: string
  apiKey?: never
  apiSecret?: never
}

/**
 * Authenticate with an API key, the credentials Twilio recommends for
 * production and the ones to use outside the default US1 region
 */
export interface TwilioApiKeyCredentials {
  /**
   * API key SID (`SK...`)
   */
  apiKey: string

  /**
   * API key secret
   */
  apiSecret: string
  authToken?: never
}

export interface TwilioOptions {
  /**
   * Twilio Account SID (`AC...`)
   */
  accountSid: string

  /**
   * Twilio Region that processes the requests, e.g. `ie1`. Requires `edge`,
   * and credentials created in that Region.
   *
   * Defaults to the `TWILIO_REGION` environment variable, then to `us1`.
   *
   * @see https://www.twilio.com/docs/global-infrastructure
   */
  region?: string

  /**
   * Twilio Edge Location of the API domain, e.g. `dublin` for the `ie1`
   * Region (`api.dublin.ie1.twilio.com`).
   *
   * Defaults to the `TWILIO_EDGE` environment variable.
   *
   * @see https://www.twilio.com/docs/global-infrastructure/edge-locations
   */
  edge?: string

  /**
   * Default phone number to send messages from
   */
  from?: string

  /**
   * Messaging Service SID (recommended by Twilio)
   */
  messagingServiceSid?: string

  /**
   * Alphanumeric sender (for supported regions)
   */
  alphanumericSender?: string

  /**
   * Maximum price per message in USD
   */
  maxPrice?: number

  /**
   * Debug mode - redirect all messages to this number
   */
  debugTo?: string

  /**
   * Enable URL shortening
   */
  shortenUrls?: boolean

  /**
   * Twilio error codes to ignore
   */
  ignoredErrorCodes?: (string | number)[]
}

export type TwilioConfig = TwilioOptions & (TwilioAuthTokenCredentials | TwilioApiKeyCredentials)

export interface TwilioTargets {
  /**
   * The phone number to send the message to
   */
  to: string

  /**
   * Override the from number for this specific message
   */
  from?: string
}
