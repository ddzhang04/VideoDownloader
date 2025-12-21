import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import PixelBlast from "./components/PixelBlast";
import React from "react";

interface AvailableFormat {
  value: string;
  label: string;
}

function App() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloads, setDownloads] = useState<{url: string, status: string}[]>([]);
  const [videoFormat, setVideoFormat] = useState("best");
  const [availableFormats, setAvailableFormats] = useState<AvailableFormat[]>([
    { value: "best", label: "Best Quality (Auto)" }
  ]);
  const [isCheckingFormats, setIsCheckingFormats] = useState(false);

  function isValidYouTubeUrl(url: string): boolean {
    return url.includes("youtube.com") || url.includes("youtu.be");
  }

  async function checkAvailableFormats(videoUrl: string) {
    if (!isValidYouTubeUrl(videoUrl)) {
      setAvailableFormats([{ value: "best", label: "Best Quality (Auto)" }]);
      return;
    }

    setIsCheckingFormats(true);
    try {
      const formats = await invoke<AvailableFormat[]>("get_available_formats", {
        url: videoUrl
      });
      setAvailableFormats(formats);
      // Reset to best if current format is not available
      if (!formats.find(f => f.value === videoFormat)) {
        setVideoFormat("best");
      }
    } catch (error) {
      console.error("Error checking formats:", error);
      // Fallback to default formats if check fails
      setAvailableFormats([
        { value: "best", label: "Best Quality (Auto)" },
        { value: "best[height<=1080]", label: "1080p or Lower" },
        { value: "best[height<=720]", label: "720p or Lower" },
        { value: "best[height<=480]", label: "480p or Lower" },
        { value: "worst", label: "Worst Quality" }
      ]);
    } finally {
      setIsCheckingFormats(false);
    }
  }

  // Debounced format checking when URL changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (url.trim() && isValidYouTubeUrl(url)) {
        checkAvailableFormats(url);
      } else {
        setAvailableFormats([{ value: "best", label: "Best Quality (Auto)" }]);
      }
    }, 1000); // Wait 1 second after user stops typing

    return () => clearTimeout(timeoutId);
  }, [url]);

  async function handleDownload() {
    if (!url.trim()) return;
    
    if (!isValidYouTubeUrl(url)) {
      setStatus("Please enter a valid YouTube URL");
      return;
    }

    setIsDownloading(true);
    setStatus("Downloading...");
    
    const newDownload = { url, status: "downloading" };
    setDownloads(prev => [newDownload, ...prev]);

    try {
      await invoke("download_video", {
        url: url,
        format: videoFormat
      });
      setStatus("Download complete!");
      setDownloads(prev => 
        prev.map(d => d.url === url ? { ...d, status: "complete" } : d)
      );
      setUrl("");
    } catch (error) {
      setStatus(`Error: ${error}`);
      setDownloads(prev => 
        prev.map(d => d.url === url ? { ...d, status: "failed" } : d)
      );
    } finally {
      setIsDownloading(false);
    }
  }

  const isValid = url.trim() && isValidYouTubeUrl(url);

  return (
    <React.Fragment>
      {/* PixelBlast Background */}
      <div style={{ 
        width: '100vw', 
        height: '100vh', 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 0,
        pointerEvents: "none",
        overflow: 'hidden'
      }}>
        <PixelBlast
          variant="circle"
          pixelSize={6}
          color="#ff0000"
          patternScale={3}
          patternDensity={1.2}
          pixelSizeJitter={0.5}
          enableRipples
          rippleSpeed={0.4}
          rippleThickness={0.12}
          rippleIntensityScale={1.5}
          liquid
          liquidStrength={0.12}
          liquidRadius={1.2}
          liquidWobbleSpeed={5}
          speed={0.6}
          edgeFade={0.25}
          transparent
          style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
        />
      </div>

      <div style={{
        width: "100%",
        minHeight: "100vh",
        paddingTop: "80px",
        paddingBottom: "40px",
        paddingLeft: "20px",
        paddingRight: "20px",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        position: "relative",
        overflowX: "hidden",
        overflowY: "auto",
        boxSizing: "border-box",
        zIndex: 1
      }}>

      <div style={{
        maxWidth: "700px",
        margin: "0 auto",
        position: "relative",
        zIndex: 1,
        backgroundColor: "transparent"
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "48px", marginTop: "0" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "16px",
            marginBottom: "12px",
            padding: "18px 24px",
            background: "rgba(255, 255, 255, 0.03)",
            borderRadius: "20px",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
            flexWrap: "wrap",
            justifyContent: "center"
          }}>
            <div style={{
              width: "56px",
              height: "56px",
              background: "linear-gradient(135deg, #ff0000 0%, #cc0000 100%)",
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 20px rgba(255, 0, 0, 0.4)"
            }}>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="#ffffff">
                <path d="M23.5 6.2c-.3-1-1-1.8-2-2.1C19.6 3.5 12 3.5 12 3.5s-7.6 0-9.5.6c-1 .3-1.7 1.1-2 2.1C0 8.1 0 12 0 12s0 3.9.5 5.8c.3 1 1 1.8 2 2.1 1.9.6 9.5.6 9.5.6s7.6 0 9.5-.6c1-.3 1.7-1.1 2-2.1.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.5 15.5v-7l6.4 3.5-6.4 3.5z"/>
              </svg>
            </div>
            <h1 style={{
              fontSize: "2rem",
              fontWeight: "800",
              background: "linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              margin: 0,
              letterSpacing: "-0.5px",
              lineHeight: "1.2",
              whiteSpace: "nowrap"
            }}>
              YouTube Downloader
            </h1>
          </div>
          <p style={{
            color: "rgba(255, 255, 255, 0.6)",
            fontSize: "1rem",
            margin: 0,
            fontWeight: "400"
          }}>
            Download your favorite videos instantly
          </p>
        </div>

        {/* Input Card */}
        <div style={{
          background: "rgba(26, 26, 26, 0.8)",
          backdropFilter: "blur(20px)",
          borderRadius: "24px",
          padding: "32px",
          marginBottom: "32px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05)",
          transition: "transform 0.3s ease, box-shadow 0.3s ease"
        }}>
          <div style={{ position: "relative", marginBottom: "20px" }}>
            <div style={{
              position: "absolute",
              left: "18px",
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 1,
              opacity: 0.5
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste YouTube URL here..."
              style={{
                width: "100%",
                padding: "18px 18px 18px 50px",
                fontSize: "1rem",
                border: url && !isValid 
                  ? "2px solid #ef4444" 
                  : "2px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "16px",
                background: "rgba(15, 15, 15, 0.6)",
                color: "#ffffff",
                outline: "none",
                boxSizing: "border-box",
                transition: "all 0.3s ease",
                fontFamily: "inherit"
              }}
              onFocus={(e) => {
                e.target.style.borderColor = url && !isValid ? "#ef4444" : "#ff0000";
                e.target.style.boxShadow = "0 0 0 4px rgba(255, 0, 0, 0.1)";
                e.target.style.background = "rgba(15, 15, 15, 0.8)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = url && !isValid ? "#ef4444" : "rgba(255, 255, 255, 0.1)";
                e.target.style.boxShadow = "none";
                e.target.style.background = "rgba(15, 15, 15, 0.6)";
              }}
            />
          </div>

          {url && !isValid && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#ef4444",
              fontSize: "0.875rem",
              margin: "0 0 20px 0",
              padding: "12px 16px",
              background: "rgba(239, 68, 68, 0.1)",
              borderRadius: "12px",
              border: "1px solid rgba(239, 68, 68, 0.2)"
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>Please enter a valid YouTube URL</span>
            </div>
          )}

          {/* Format Selection */}
          <div style={{ marginBottom: "20px" }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "8px"
            }}>
              <label style={{
                display: "block",
                color: "rgba(255, 255, 255, 0.8)",
                fontSize: "0.9rem",
                fontWeight: "500"
              }}>
                Video Format
              </label>
              {isCheckingFormats && (
                <span style={{
                  color: "rgba(255, 255, 255, 0.5)",
                  fontSize: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}>
                  <span style={{
                    width: "12px",
                    height: "12px",
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "#fff",
                    borderRadius: "50%",
                    animation: "spin 0.8s linear infinite",
                    display: "inline-block"
                  }} />
                  Checking formats...
                </span>
              )}
            </div>
            <div style={{ position: "relative" }}>
              <select
                value={videoFormat}
                onChange={(e) => setVideoFormat(e.target.value)}
                disabled={isDownloading || isCheckingFormats}
                style={{
                  width: "100%",
                  padding: "14px 16px",
                  fontSize: "1rem",
                  border: "2px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "16px",
                  background: "rgba(15, 15, 15, 0.6)",
                  color: "#ffffff",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "all 0.3s ease",
                  fontFamily: "inherit",
                  cursor: (isDownloading || isCheckingFormats) ? "not-allowed" : "pointer",
                  opacity: isCheckingFormats ? 0.6 : 1,
                  appearance: "none",
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1L6 6L11 1' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`,
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 16px center",
                  paddingRight: "40px"
                }}
                onFocus={(e) => {
                  if (!isDownloading && !isCheckingFormats) {
                    e.target.style.borderColor = "#ff0000";
                    e.target.style.boxShadow = "0 0 0 4px rgba(255, 0, 0, 0.1)";
                    e.target.style.background = "rgba(15, 15, 15, 0.8)";
                  }
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "rgba(255, 255, 255, 0.1)";
                  e.target.style.boxShadow = "none";
                  e.target.style.background = "rgba(15, 15, 15, 0.6)";
                }}
              >
                {availableFormats.map((format) => (
                  <option key={format.value} value={format.value}>
                    {format.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleDownload}
            disabled={isDownloading || !isValid}
            style={{
              width: "100%",
              padding: "18px",
              fontSize: "1.125rem",
              fontWeight: "700",
              border: "none",
              borderRadius: "16px",
              background: isDownloading || !isValid 
                ? "rgba(255, 255, 255, 0.1)" 
                : "linear-gradient(135deg, #ff0000 0%, #cc0000 100%)",
              color: "#ffffff",
              cursor: isDownloading || !isValid ? "not-allowed" : "pointer",
              transition: "all 0.3s ease",
              boxShadow: isDownloading || !isValid 
                ? "none" 
                : "0 8px 24px rgba(255, 0, 0, 0.4), 0 0 0 0 rgba(255, 0, 0, 0.5)",
              position: "relative",
              overflow: "hidden",
              fontFamily: "inherit",
              letterSpacing: "0.5px"
            }}
            onMouseEnter={(e) => {
              if (!isDownloading && isValid) {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 12px 32px rgba(255, 0, 0, 0.5), 0 0 0 4px rgba(255, 0, 0, 0.2)";
              }
            }}
            onMouseLeave={(e) => {
              if (!isDownloading && isValid) {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(255, 0, 0, 0.4), 0 0 0 0 rgba(255, 0, 0, 0.5)";
              }
            }}
            onMouseDown={(e) => {
              if (!isDownloading && isValid) {
                e.currentTarget.style.transform = "translateY(0)";
              }
            }}
          >
            {isDownloading ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
                <span style={{
                  width: "20px",
                  height: "20px",
                  border: "3px solid rgba(255,255,255,0.3)",
                  borderTopColor: "#fff",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite"
                }} />
                <span>Downloading...</span>
              </span>
            ) : (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Download Video</span>
              </span>
            )}
          </button>

          {status && (
            <div style={{
              marginTop: "24px",
              padding: "16px 20px",
              borderRadius: "16px",
              background: status.includes("Error") || status.includes("valid")
                ? "rgba(239, 68, 68, 0.15)" 
                : status.includes("complete")
                  ? "rgba(34, 197, 94, 0.15)"
                  : "rgba(255, 0, 0, 0.15)",
              border: status.includes("Error") || status.includes("valid")
                ? "1px solid rgba(239, 68, 68, 0.3)" 
                : status.includes("complete")
                  ? "1px solid rgba(34, 197, 94, 0.3)"
                  : "1px solid rgba(255, 0, 0, 0.3)",
              color: status.includes("Error") || status.includes("valid")
                ? "#fca5a5" 
                : status.includes("complete")
                  ? "#86efac"
                  : "#fca5a5",
              fontSize: "0.95rem",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              animation: "slideDown 0.3s ease"
            }}>
              {status.includes("complete") ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              ) : status.includes("Error") || status.includes("valid") ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              )}
              <span>{status}</span>
            </div>
          )}
        </div>

        {/* Downloads List */}
        {downloads.length > 0 && (
          <div style={{
            background: "rgba(26, 26, 26, 0.8)",
            backdropFilter: "blur(20px)",
            borderRadius: "24px",
            padding: "32px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5)"
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "24px"
            }}>
              <div style={{
                width: "40px",
                height: "40px",
                background: "rgba(255, 0, 0, 0.2)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff0000" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              </div>
              <h2 style={{
                fontSize: "1.5rem",
                fontWeight: "700",
                color: "#ffffff",
                margin: 0
              }}>
                Recent Downloads
              </h2>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {downloads.slice(0, 5).map((download, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px 20px",
                    background: "rgba(15, 15, 15, 0.6)",
                    borderRadius: "16px",
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                    transition: "all 0.2s ease",
                    animation: "slideDown 0.3s ease",
                    animationDelay: `${index * 0.05}s`,
                    animationFillMode: "both"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(15, 15, 15, 0.8)";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
                    e.currentTarget.style.transform = "translateX(4px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(15, 15, 15, 0.6)";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.05)";
                    e.currentTarget.style.transform = "translateX(0)";
                  }}
                >
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flex: 1,
                    minWidth: 0
                  }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: download.status === "complete" 
                        ? "#22c55e"
                        : download.status === "failed"
                          ? "#ef4444"
                          : "#ff0000",
                      boxShadow: download.status === "complete" 
                        ? "0 0 8px rgba(34, 197, 94, 0.5)"
                        : download.status === "failed"
                          ? "0 0 8px rgba(239, 68, 68, 0.5)"
                          : "0 0 8px rgba(255, 0, 0, 0.5)",
                      flexShrink: 0
                    }} />
                    <span style={{
                      color: "rgba(255, 255, 255, 0.8)",
                      fontSize: "0.9rem",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      fontFamily: "'SF Mono', 'Monaco', monospace"
                    }}>
                      {download.url}
                    </span>
                  </div>
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexShrink: 0,
                    marginLeft: "16px"
                  }}>
                    <span style={{
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      padding: "6px 14px",
                      borderRadius: "20px",
                      background: download.status === "complete" 
                        ? "rgba(34, 197, 94, 0.2)"
                        : download.status === "failed"
                          ? "rgba(239, 68, 68, 0.2)"
                          : "rgba(255, 0, 0, 0.2)",
                      border: download.status === "complete" 
                        ? "1px solid rgba(34, 197, 94, 0.3)"
                        : download.status === "failed"
                          ? "1px solid rgba(239, 68, 68, 0.3)"
                          : "1px solid rgba(255, 0, 0, 0.3)",
                      color: download.status === "complete"
                        ? "#86efac"
                        : download.status === "failed"
                          ? "#fca5a5"
                          : "#fca5a5",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px"
                    }}>
                      {download.status}
                    </span>
                    {download.status === "complete" && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(30px, -30px) scale(1.1); }
          }
          @keyframes slideDown {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
      </div>
      </div>
    </React.Fragment>
  );
}

export default App;