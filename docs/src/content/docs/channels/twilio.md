# Twilio SMS Channel

The Twilio channel allows you to send SMS notifications via the Twilio service. This channel supports regular phone numbers, Twilio messaging services, and alphanumeric senders. It uses the Twilio Programmable SMS API.

## Batching

This channel does **not support batching**. Each SMS is sent individually.

## Configuration

```ts
import { createFacteur } from '@facteurjs/core'
import { twilioChannel } from '@facteurjs/core/channels/twilio'

export const facteur = createFacteur({
  discoverer: { searchDirectory: new URL('./notifications/', import.meta.url) },
  channels: {
    twilio: twilioChannel({
      // Required configuration
      accountSid: 'your-twilio-account-sid',
      authToken: 'your-twilio-auth-token',

      // Or authenticate with an API key instead of the auth token
      // apiKey: 'your-twilio-api-key-sid',
      // apiSecret: 'your-twilio-api-key-secret',

      // Default phone number to send messages from
      from: '+1234567890',

      // Twilio messaging service SID (recommended by Twilio)
      messagingServiceSid: 'your-messaging-service-sid',

      // Alphanumeric sender (for supported regions)
      alphanumericSender: 'YourApp',

      // Maximum price per message in USD
      maxPrice: 0.05,

      // Debug mode - redirect all messages to this number
      debugTo: '+1234567890',

      // Enable URL shortening
      shortenUrls: true,

      // Twilio error codes to ignore
      ignoredErrorCodes: [21614, '*'],
    }),
  },
})
```

## Configuration Options

- **`accountSid`** (required): Your Twilio account SID
- **`authToken`**: Your Twilio authentication token. Required unless you set `apiKey` and `apiSecret`
- **`apiKey`** and **`apiSecret`**: An API key SID (`SK...`) and its secret, used instead of `authToken`
- **`region`** (optional): The [Twilio Region](https://www.twilio.com/docs/global-infrastructure) that processes the requests, such as `ie1`. Requires `edge`. Defaults to the `TWILIO_REGION` environment variable, then to `us1`
- **`edge`** (optional): The [Edge Location](https://www.twilio.com/docs/global-infrastructure/edge-locations) of the API domain, such as `dublin` for `ie1`. Defaults to the `TWILIO_EDGE` environment variable
- **`from`** (optional): Default phone number to send messages from
- **`messagingServiceSid`** (optional): Twilio messaging service SID (recommended)
- **`alphanumericSender`** (optional): Alphanumeric sender for supported regions
- **`maxPrice`** (optional): Maximum price per message in USD
- **`debugTo`** (optional): In debug mode, redirect all messages to this number
- **`shortenUrls`** (optional): Enable automatic URL shortening
- **`ignoredErrorCodes`** (optional): List of Twilio error codes to ignore (use `'*'` to ignore all errors)

### Regions

By default, Twilio processes and stores your messages in the US1 Region. To use another Region, such as IE1 (Ireland), set both `region` and `edge`: the channel then sends its requests to `api.dublin.ie1.twilio.com`. A `region` without an `edge` throws `E_TWILIO_EDGE_REQUIRED`, because Twilio processes the requests of the Region-only domain (`api.ie1.twilio.com`) in US1 and [has retired those domains](https://www.twilio.com/docs/global-infrastructure/api-domain-migration-guide).

Credentials are Region-specific: [create an API key in the target Region](https://www.twilio.com/docs/global-infrastructure/messaging-api-with-twilio-regions) and use it with your account SID.

```ts
twilioChannel({
  accountSid: process.env.TWILIO_ACCOUNT_SID!,
  apiKey: process.env.TWILIO_API_KEY_SID!,
  apiSecret: process.env.TWILIO_API_KEY_SECRET!,
  messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID!,
  region: 'ie1',
  edge: 'dublin',
})
```

Programmable Messaging is not available in every Region, and some messaging features, senders and options differ outside US1. Check [regional product availability](https://www.twilio.com/docs/global-infrastructure/regional-product-and-feature-availability) and the [IE1 messaging features](https://www.twilio.com/docs/global-infrastructure/messaging-eu-feature-availability) before you move. The edge in the domain does not pin the network path your requests take; see [Understanding Edge Locations](https://www.twilio.com/docs/global-infrastructure/understanding-edge-locations).

## Targets

The Twilio channel targets are:

```ts
await facteur
  .notification(MyNotification)
  .via({
    twilio: {
      // Recipient phone number (required)
      to: '+1234567890',

      // Optional: override the sender for this specific message
      from: '+0987654321',
    },
  })
  .send()
```

### Target Properties

- **`to`** (required): The recipient's phone number in international format
- **`from`** (optional): Override the sender for this specific message

## Message Features

```ts
import { Notification } from '@facteurjs/core/types'
import { TwilioMessage } from '@facteurjs/core/channels/twilio'

export default class SmsNotification extends Notification<undefined> {
  asTwilioMessage() {
    return TwilioMessage.create().setBody('Your verification code is: 123456')
  }
}
```

Use `.via({ twilio: { to: '+33612345678' } }).send()` for this anonymous notification. `TwilioMessage` also supports `setFrom()`, `setMessagingServiceSid()`, `setAlphanumericSender()`, `setMaxPrice()`, `setValidityPeriod()`, `setForceDelivery()`, `setProvideFeedback()` and `setApplicationSid()`.

The sender priority is message `from`, target `from`, configured `from`, message alphanumeric sender, then configured alphanumeric sender. Ignored error codes are treated as successful sends; avoid `'*'` when you need delivery failures to be reported.
