import { mock } from 'node:test'

import Twilio from 'twilio'
import { test } from '@japa/runner'

import type { TwilioConfig } from '../src/channels/twilio/types.ts'
import { TwilioMessage } from '../src/channels/twilio/message.ts'
import { twilioChannel } from '../src/channels/twilio/channel.ts'

const accountSid = 'AC00000000000000000000000000000000'
const message = TwilioMessage.create().setBody('Hello')
const targets = { to: '+353870000000' }

function mockTwilioApi() {
  return mock.method(Twilio.RequestClient.prototype, 'request', async () => ({
    statusCode: 201,
    body: { sid: 'SM00000000000000000000000000000000' },
    headers: {},
  }))
}

test.group('Twilio channel | client', (group) => {
  group.each.setup(() => {
    const { TWILIO_REGION, TWILIO_EDGE } = process.env
    delete process.env.TWILIO_REGION
    delete process.env.TWILIO_EDGE

    return () => {
      mock.restoreAll()
      if (TWILIO_REGION !== undefined) process.env.TWILIO_REGION = TWILIO_REGION
      if (TWILIO_EDGE !== undefined) process.env.TWILIO_EDGE = TWILIO_EDGE
    }
  })

  test('authenticates with the account SID and auth token', async ({ assert }) => {
    const request = mockTwilioApi()

    await twilioChannel({ accountSid, authToken: 'auth-token' }).send({ message, targets })

    const [options] = request.mock.calls[0]!.arguments as [Record<string, any>]
    assert.equal(
      options.uri,
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    )
    assert.equal(options.username, accountSid)
    assert.equal(options.password, 'auth-token')
  })

  test('authenticates with an API key on behalf of the account', async ({ assert }) => {
    const request = mockTwilioApi()

    await twilioChannel({ accountSid, apiKey: 'SK-key', apiSecret: 'key-secret' }).send({
      message,
      targets,
    })

    const [options] = request.mock.calls[0]!.arguments as [Record<string, any>]
    assert.equal(
      options.uri,
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    )
    assert.equal(options.username, 'SK-key')
    assert.equal(options.password, 'key-secret')
  })

  test('sends requests to the configured region and edge', async ({ assert }) => {
    const request = mockTwilioApi()

    await twilioChannel({
      accountSid,
      apiKey: 'SK-key',
      apiSecret: 'key-secret',
      region: 'ie1',
      edge: 'dublin',
    }).send({ message, targets })

    const [options] = request.mock.calls[0]!.arguments as [Record<string, any>]
    assert.equal(new URL(options.uri).hostname, 'api.dublin.ie1.twilio.com')
  })

  test('sends requests to a region set without an edge', async ({ assert }) => {
    const request = mockTwilioApi()

    await twilioChannel({ accountSid, authToken: 'auth-token', region: 'au1' }).send({
      message,
      targets,
    })

    const [options] = request.mock.calls[0]!.arguments as [Record<string, any>]
    assert.equal(new URL(options.uri).hostname, 'api.au1.twilio.com')
  })
})

test('requires either an auth token or an API key with its secret', ({ expectTypeOf }) => {
  expectTypeOf<{ accountSid: string; authToken: string }>().toMatchTypeOf<TwilioConfig>()
  expectTypeOf<{
    accountSid: string
    apiKey: string
    apiSecret: string
  }>().toMatchTypeOf<TwilioConfig>()

  expectTypeOf<{ accountSid: string }>().not.toMatchTypeOf<TwilioConfig>()
  expectTypeOf<{ accountSid: string; apiKey: string }>().not.toMatchTypeOf<TwilioConfig>()
  expectTypeOf<{
    accountSid: string
    authToken: string
    apiKey: string
    apiSecret: string
  }>().not.toMatchTypeOf<TwilioConfig>()
})
