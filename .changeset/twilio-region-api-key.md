---
'@facteurjs/core': minor
---

Add `region` and `edge` options to the Twilio channel, to send SMS through a Twilio Region other than US1, such as Ireland (`ie1` with the `dublin` edge). A `region` without an `edge` throws `E_TWILIO_EDGE_REQUIRED`. The channel also accepts an API key (`apiKey` and `apiSecret`) in place of the auth token.

`TwilioConfig` is now a type alias that requires either `authToken` or `apiKey` and `apiSecret`, so an interface can no longer extend it. Extend `TwilioOptions` instead, which holds every other option.
