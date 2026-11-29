import { newId } from '@mediajack/core'
import type { SqlDatabase } from './database'

/** Records per-field HLC-style entries in `change_log` for future sync. */
export class ChangeLog {
  private deviceId: Promise<string | undefined> | undefined
  private counter = 0

  constructor(private readonly db: SqlDatabase) {}

  async record(table: string, rowId: string, fields: Record<string, unknown>): Promise<void> {
    const deviceId = await this.getDeviceId()
    if (!deviceId) return

    for (const [field, value] of Object.entries(fields)) {
      const hlc = `${String(Date.now()).padStart(13, '0')}-${String(this.counter++).padStart(4, '0')}-${deviceId}`
      await this.db.execute(
        'INSERT INTO change_log (id, device_id, hlc, table_name, row_id, field, value_json) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [newId(), deviceId, hlc, table, rowId, field, JSON.stringify(value ?? null)],
      )
    }
  }

  private getDeviceId(): Promise<string | undefined> {
    this.deviceId ??= this.db
      .select<{ value: string }[]>("SELECT value FROM meta WHERE key = 'device_id' LIMIT 1")
      .then((rows) => rows[0]?.value)
    return this.deviceId
  }
}
