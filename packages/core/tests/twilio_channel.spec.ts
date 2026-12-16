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

const twilioEnv = ['TWILIO_REGION', 'TWILIO_EDGE', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN']

test.group('Twilio channel | client', (group) => {
  group.each.setup(() => {
    const original = Object.fromEntries(twilioEnv.map((name) => [name, process.env[name]]))
    for (const name of twilioEnv) delete process.env[name]

    return () => {
      mock.restoreAll()
      for (const name of twilioEnv) {
        if (original[name] === undefined) delete process.env[name]
        else process.env[name] = original[name]
      }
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

  test('refuses a region without an edge', ({ assert }) => {
    assert.throws(
      () => twilioChannel({ accountSid, authToken: 'auth-token', region: 'ie1' }),
      'The Twilio region "ie1" requires an edge location. Set the "edge" option or the TWILIO_EDGE environment variable',
    )
  })

  test('falls back to the region and edge environment variables', async ({ assert }) => {
    const request = mockTwilioApi()
    process.env.TWILIO_REGION = 'ie1'
    process.env.TWILIO_EDGE = 'dublin'

    await twilioChannel({ accountSid, authToken: 'auth-token' }).send({ message, targets })
    await twilioChannel({ accountSid, authToken: 'auth-token', region: 'ie1' }).send({
      message,
      targets,
    })

    const hostnames = request.mock.calls.map(
      (call) => new URL((call.arguments[0] as Record<string, any>).uri).hostname,
    )
    assert.deepEqual(hostnames, ['api.dublin.ie1.twilio.com', 'api.dublin.ie1.twilio.com'])
  })

  test('prefers the configured region and edge over the environment', async ({ assert }) => {
    const request = mockTwilioApi()
    process.env.TWILIO_REGION = 'us1'
    process.env.TWILIO_EDGE = 'ashburn'

    await twilioChannel({
      accountSid,
      authToken: 'auth-token',
      region: 'ie1',
      edge: 'dublin',
    }).send({ message, targets })

    const [options] = request.mock.calls[0]!.arguments as [Record<string, any>]
    assert.equal(new URL(options.uri).hostname, 'api.dublin.ie1.twilio.com')
  })

  test('never falls back to the auth token when the API key is empty', async ({ assert }) => {
    const request = mockTwilioApi()
    process.env.TWILIO_AUTH_TOKEN = 'environment-auth-token'

    await assert.rejects(
      () =>
        twilioChannel({ accountSid, apiKey: '', apiSecret: 'key-secret' }).send({
          message,
          targets,
        }),
      'username is required',
    )
    assert.equal(request.mock.callCount(), 0)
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
