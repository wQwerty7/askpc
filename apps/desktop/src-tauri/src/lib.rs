mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::save_settings,
            commands::index_folders,
            commands::search_files,
            commands::delete_index,
            commands::open_file,
            commands::open_folder,
            commands::ai_answer,
            commands::default_folders,
            commands::save_ai_key,
            commands::ai_key_saved
        ])
        .run(tauri::generate_context!())
        .expect("error while running askpc");
}
