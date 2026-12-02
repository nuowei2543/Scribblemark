use serde::Deserialize;
use std::collections::HashSet;
use tauri::{
    menu::{
        CheckMenuItem, MenuBuilder, MenuItem, MenuItemKind, PredefinedMenuItem,
        SubmenuBuilder,
    },
    AppHandle, Wry,
};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MenuSpec {
    kind: String,
    id: Option<String>,
    label: Option<String>,
    role: Option<String>,
    accelerator: Option<String>,
    enabled: Option<bool>,
    checked: Option<bool>,
    children: Option<Vec<MenuSpec>>,
}

fn label_of(spec: &MenuSpec) -> Result<&str, String> {
    spec.label
        .as_deref()
        .filter(|label| !label.is_empty())
        .ok_or_else(|| "A menu label is required.".to_string())
}

fn id_of(spec: &MenuSpec) -> Result<&str, String> {
    spec.id
        .as_deref()
        .filter(|id| !id.is_empty())
        .ok_or_else(|| "A menu item ID is required.".to_string())
}

fn predefined_item(
    app: &AppHandle,
    role: &str,
) -> Result<PredefinedMenuItem<Wry>, String> {
    let item = match role {
        "about" => PredefinedMenuItem::about(app, None, None),
        "bringAllToFront" => PredefinedMenuItem::bring_all_to_front(app, None),
        "closeWindow" => PredefinedMenuItem::close_window(app, None),
        "copy" => PredefinedMenuItem::copy(app, None),
        "cut" => PredefinedMenuItem::cut(app, None),
        "fullscreen" => PredefinedMenuItem::fullscreen(app, None),
        "hide" => PredefinedMenuItem::hide(app, None),
        "hideOthers" => PredefinedMenuItem::hide_others(app, None),
        "maximize" => PredefinedMenuItem::maximize(app, None),
        "minimize" => PredefinedMenuItem::minimize(app, None),
        "paste" => PredefinedMenuItem::paste(app, None),
        "quit" => PredefinedMenuItem::quit(app, None),
        "redo" => PredefinedMenuItem::redo(app, None),
        "selectAll" => PredefinedMenuItem::select_all(app, None),
        "services" => PredefinedMenuItem::services(app, None),
        "showAll" => PredefinedMenuItem::show_all(app, None),
        "undo" => PredefinedMenuItem::undo(app, None),
        _ => return Err(format!("Unknown predefined menu role: {role}")),
    };
    item.map_err(|error| error.to_string())
}

fn build_item(
    app: &AppHandle,
    spec: &MenuSpec,
) -> Result<MenuItemKind<Wry>, String> {
    match spec.kind.as_str() {
        "separator" => PredefinedMenuItem::separator(app)
            .map(MenuItemKind::Predefined)
            .map_err(|error| error.to_string()),
        "predefined" => {
            let role = spec
                .role
                .as_deref()
                .ok_or_else(|| "A predefined menu role is required.".to_string())?;
            predefined_item(app, role).map(MenuItemKind::Predefined)
        }
        "normal" => MenuItem::with_id(
            app,
            id_of(spec)?,
            label_of(spec)?,
            spec.enabled.unwrap_or(true),
            spec.accelerator.as_deref(),
        )
        .map(MenuItemKind::MenuItem)
        .map_err(|error| error.to_string()),
        "checkbox" => CheckMenuItem::with_id(
            app,
            id_of(spec)?,
            label_of(spec)?,
            spec.enabled.unwrap_or(true),
            spec.checked.unwrap_or(false),
            spec.accelerator.as_deref(),
        )
        .map(MenuItemKind::Check)
        .map_err(|error| error.to_string()),
        "submenu" => {
            let submenu = SubmenuBuilder::new(app, label_of(spec)?)
                .enabled(spec.enabled.unwrap_or(true))
                .build()
                .map_err(|error| error.to_string())?;
            for child in spec.children.as_deref().unwrap_or_default() {
                let item = build_item(app, child)?;
                submenu
                    .append(&item)
                    .map_err(|error| error.to_string())?;
            }
            Ok(MenuItemKind::Submenu(submenu))
        }
        kind => Err(format!("Unknown menu item kind: {kind}")),
    }
}

fn validate_unique_ids(spec: &MenuSpec, ids: &mut HashSet<String>) -> Result<(), String> {
    match spec.kind.as_str() {
        "normal" | "checkbox" => {
            let id = id_of(spec)?.to_string();
            if !ids.insert(id.clone()) {
                return Err(format!("Duplicate menu item ID: {id}"));
            }
            label_of(spec)?;
        }
        "submenu" => {
            label_of(spec)?;
            for child in spec.children.as_deref().unwrap_or_default() {
                validate_unique_ids(child, ids)?;
            }
        }
        "separator" => {}
        "predefined" => {
            spec.role
                .as_deref()
                .filter(|role| !role.is_empty())
                .ok_or_else(|| "A predefined menu role is required.".to_string())?;
        }
        kind => return Err(format!("Unknown menu item kind: {kind}")),
    }
    Ok(())
}

fn validate_menu_specs(menus: &[MenuSpec]) -> Result<(), String> {
    let mut ids = HashSet::new();
    for spec in menus {
        validate_unique_ids(spec, &mut ids)?;
    }
    Ok(())
}

#[tauri::command]
pub fn configure_app_menu(
    app: AppHandle,
    menus: Vec<MenuSpec>,
) -> Result<(), String> {
    validate_menu_specs(&menus)?;
    let mut builder = MenuBuilder::new(&app);
    for spec in &menus {
        if spec.kind != "submenu" {
            return Err("Top-level menu entries must be submenus.".to_string());
        }
        let item = build_item(&app, spec)?;
        builder = builder.item(&item);
    }
    let menu = builder.build().map_err(|error| error.to_string())?;
    app.set_menu(menu)
        .map(|_| ())
        .map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn normal(id: &str) -> MenuSpec {
        MenuSpec {
            kind: "normal".to_string(),
            id: Some(id.to_string()),
            label: Some(id.to_string()),
            role: None,
            accelerator: None,
            enabled: None,
            checked: None,
            children: None,
        }
    }

    #[test]
    fn rejects_duplicate_menu_ids() {
        let menus = vec![MenuSpec {
            kind: "submenu".to_string(),
            id: None,
            label: Some("Help".to_string()),
            role: None,
            accelerator: None,
            enabled: None,
            checked: None,
            children: Some(vec![normal("app.about"), normal("app.about")]),
        }];

        assert_eq!(
            validate_menu_specs(&menus),
            Err("Duplicate menu item ID: app.about".to_string())
        );
    }

    #[test]
    fn accepts_unique_menu_ids() {
        let menus = vec![
            MenuSpec {
                kind: "submenu".to_string(),
                id: None,
                label: Some("Scribblemark".to_string()),
                role: None,
                accelerator: None,
                enabled: None,
                checked: None,
                children: Some(vec![normal("app.about")]),
            },
            MenuSpec {
                kind: "submenu".to_string(),
                id: None,
                label: Some("Help".to_string()),
                role: None,
                accelerator: None,
                enabled: None,
                checked: None,
                children: Some(vec![normal("help.about")]),
            },
        ];

        assert_eq!(validate_menu_specs(&menus), Ok(()));
    }
}
