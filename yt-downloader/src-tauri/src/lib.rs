// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use std::process::Command;
use std::env;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct AvailableFormat {
    pub value: String,
    pub label: String,
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn get_available_formats(url: String) -> Result<Vec<AvailableFormat>, String> {
    let output = Command::new("yt-dlp")
        .args([
            "--list-formats",
            &url
        ])
        .output()
        .map_err(|e| e.to_string())?;
    
    if !output.status.success() {
        return Err("Failed to fetch available formats".to_string());
    }
    
    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut available_formats = Vec::new();
    
    // Always include "best" as it's always available (this means no -f flag, let yt-dlp decide)
    available_formats.push(AvailableFormat {
        value: "best".to_string(),
        label: "Best Quality (Auto)".to_string(),
    });
    
    // Check for audio-only format - this is usually reliable
    if stdout.contains("audio only") {
        available_formats.push(AvailableFormat {
            value: "bestaudio".to_string(),
            label: "Audio Only (Best)".to_string(),
        });
    }
    
    // Always add worst quality as a fallback option
    available_formats.push(AvailableFormat {
        value: "worst".to_string(),
        label: "Worst Quality".to_string(),
    });
    
    Ok(available_formats)
}

#[tauri::command]
async fn download_video(url: String, format: String) -> Result<String, String> {
    // Get user's Downloads folder
    let home_dir = env::var("HOME")
        .map_err(|_| "Could not find home directory".to_string())?;
    let downloads_dir = format!("{}/Downloads", home_dir);
    
    let mut args = vec![
        "-o".to_string(), 
        format!("{}/%(title)s.%(ext)s", downloads_dir),
    ];
    
    // Add format selection - for "best", don't specify -f to let yt-dlp use its default
    // which will download and merge the best available formats
    if format != "best" {
        args.push("-f".to_string());
        args.push(format.clone());
    }
    
    args.push(url);
    
    let output = Command::new("yt-dlp")
        .args(&args)
        .output()
        .map_err(|e| e.to_string())?;
    
    if output.status.success() {
        Ok(format!("Download complete! Saved to: {}", downloads_dir))
    } else {
        let error_msg = String::from_utf8_lossy(&output.stderr);
        
        // Filter out warnings and extract just the ERROR lines
        let error_lines: Vec<&str> = error_msg
            .lines()
            .filter(|line| {
                line.trim().starts_with("ERROR:") && 
                !line.contains("WARNING:") &&
                !line.contains("Falling back") &&
                !line.contains("nsig extraction") &&
                !line.contains("SABR streaming")
            })
            .collect();
        
        // Check if it's a format error
        let has_format_error = error_msg.contains("Requested format is not available") || 
                              error_msg.contains("format is not available");
        
        if has_format_error {
            Err("The selected format is not available for this video. Please try 'Best Quality (Auto)' format instead.".to_string())
        } else if !error_lines.is_empty() {
            // Extract just the error message part after "ERROR: "
            let clean_errors: Vec<String> = error_lines
                .iter()
                .map(|line| {
                    if let Some(pos) = line.find("ERROR: ") {
                        line[pos + 7..].trim().to_string()
                    } else {
                        line.trim().to_string()
                    }
                })
                .collect();
            
            Err(clean_errors.join(" "))
        } else {
            Err("Download failed. Please try again or use 'Best Quality (Auto)' format.".to_string())
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![greet, download_video, get_available_formats])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
