---
'@facteurjs/adonisjs': patch
---

Resolve the Lucid connection of `channels.database()` on every query, as `databases.lucid()` already does. Notifications are now written inside a Lucid global transaction, such as `testUtils.db().withGlobalTransaction()`, and still work after the connection is closed and reopened.
