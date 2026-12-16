import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'

import { test } from '@japa/runner'
import { Notification } from '@facteurjs/core/types'
import { DatabaseMessage } from '@facteurjs/core/database'
import type { Database } from '@adonisjs/lucid/database'
import { defineConfig as defineDatabaseConfig } from '@adonisjs/lucid'
import { IgnitorFactory } from '@adonisjs/core/factories'

import NotificationsProvider from '../src/providers/facteur_provider.ts'
import { defineConfig } from '../src/define_config.ts'
import { channels } from '../src/channels.ts'

class InvoicePaidNotification extends Notification<undefined> {
  static override options = { name: 'Invoice Paid', deliverBy: { database: true } }

  asDatabaseMessage() {
    return DatabaseMessage.create().setContent({ title: 'Invoice paid' })
  }
}

async function setupApp(cleanup: (callback: () => Promise<void>) => void) {
  const directory = await mkdtemp(join(tmpdir(), 'facteur-adonisjs-'))
  cleanup(() => rm(directory, { recursive: true, force: true }))

  const app = new IgnitorFactory()
    .withCoreProviders()
    .withCoreConfig()
    .merge({
      config: {
        database: defineDatabaseConfig({
          connection: 'sqlite',
          connections: {
            sqlite: {
              client: 'better-sqlite3',
              connection: { filename: join(directory, 'db.sqlite3') },
              useNullAsDefault: true,
            },
          },
        }),
        notifications: defineConfig({ channels: { database: channels.database({}) } }),
      },
      rcFileContents: {
        providers: [
          () => import('@adonisjs/lucid/database_provider'),
          async () => ({ default: NotificationsProvider }),
        ],
      },
    })
    .create(new URL('../', import.meta.url))
    .createApp('web')
  cleanup(() => app.terminate())

  await app.init()
  await app.boot()

  const db: Database = await app.container.make('lucid.db')
  await db.connection().schema.createTable('notifications', (table) => {
    table.increments('id').primary()
    table.text('notifiable_id').notNullable()
    table.text('tenant_id').nullable()
    table.text('type').notNullable()
    table.json('content').notNullable()
    table.text('status').notNullable().defaultTo('unseen')
    table.json('tags').nullable()
    table.timestamp('read_at').nullable()
    table.timestamp('seen_at').nullable()
    table.timestamp('created_at').notNullable()
    table.timestamp('updated_at').nullable()
  })

  const facteur = await app.container.make('notifications.manager')
  const send = () =>
    facteur
      .notification(InvoicePaidNotification)
      .via({ database: { notifiableId: 'user-1' } })
      .send()

  return { db, send }
}

test.group('Database channel | Lucid connection', () => {
  test('writes notifications inside the global transaction', async ({ assert, cleanup }) => {
    const { db, send } = await setupApp(cleanup)

    await db.beginGlobalTransaction()
    cleanup(async () => {
      if (db.connectionGlobalTransactions.size) await db.rollbackGlobalTransaction()
    })

    await send()
    assert.lengthOf(await db.from('notifications'), 1)

    await db.rollbackGlobalTransaction()
    assert.lengthOf(await db.from('notifications'), 0)
  })

  test('writes notifications after the connection is closed and reopened', async ({
    assert,
    cleanup,
  }) => {
    const { db, send } = await setupApp(cleanup)

    await send()
    await db.manager.closeAll()
    await send()

    assert.lengthOf(await db.from('notifications'), 2)
  })
})
