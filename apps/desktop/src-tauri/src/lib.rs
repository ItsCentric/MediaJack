#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations(
          "sqlite:mediajack.db",
          vec![tauri_plugin_sql::Migration {
            version: 1,
            description: "create_media_tracker_schema",
            sql: include_str!("../../../../packages/storage/migrations/001_initial.sql"),
            kind: tauri_plugin_sql::MigrationKind::Up,
          }],
        )
        .build(),
    )
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
