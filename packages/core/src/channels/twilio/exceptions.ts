import { createError } from '@poppinss/exception'

/**
 * Thrown when a Twilio Region is configured without an Edge Location. Twilio
 * processes the requests of a Region-only domain (`api.ie1.twilio.com`) in
 * US1 and has retired those domains.
 *
 * @see https://www.twilio.com/docs/global-infrastructure/api-domain-migration-guide
 */
export const E_TWILIO_EDGE_REQUIRED = createError<[region: string]>(
  'The Twilio region "%s" requires an edge location. Set the "edge" option or the TWILIO_EDGE environment variable',
  'E_TWILIO_EDGE_REQUIRED',
  500,
)

export const errors = {
  E_TWILIO_EDGE_REQUIRED,
}
