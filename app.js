(function () {
  "use strict";

  const REPO_URL = "https://github.com/pralayrabha/Beamshare";
  const RELEASES_API = "https://api.github.com/repos/pralayrabha/Beamshare/releases?per_page=20";
  const BASE_DL = "https://github.com/pralayrabha/Beamshare/releases/latest/download/";

  const OS_META = {
    android: {
      label: "Android",
      fullLabel: "Android (APK)",
      tip: "On Android, grant All files access in Settings when you want to browse and share your phone storage via File Access.",
      beamReq: "Android phone or tablet · Direct APK install",
      streamReq: "Android phone or tablet · Background service APK",
    },
    windows: {
      label: "Windows",
      fullLabel: "Windows (x64)",
      tip: "Most Windows users should pick Beamshare Setup (.exe). Use Portable if you prefer not to run an installer.",
      beamReq: "Windows 10 / 11 · 64-bit (x64)",
      streamReq: "Windows 10 / 11 · Standalone desktop .exe",
    },
    linux: {
      label: "Linux",
      fullLabel: "Linux (x64)",
      tip: "On Debian/Ubuntu, install the .deb package. On other distributions, make the AppImage executable and run it.",
      beamReq: "Linux 64-bit (x64) · AppImage or .deb",
      streamReq: "Linux 64-bit (x64) · Standalone executable",
    },
  };

  // Verified static fallback matching published GitHub release assets
  const STATIC_RELEASE = {
    tag: "latest",
    name: "Latest Release",
    updatedAt: "2026-12-29T12:05:00Z",
    assets: [
      {
        app: "beamshare",
        os: "android",
        label: "Android APK",
        filename: "Beamshare-Android.apk",
        size: 221450609,
        recommended: true,
        url: BASE_DL + "Beamshare-Android.apk",
      },
      {
        app: "phonestream",
        os: "android",
        label: "Android APK (Background Service)",
        filename: "PhoneStream-Android.apk",
        size: 18264362,
        recommended: true,
        url: BASE_DL + "PhoneStream-Android.apk",
      },
      {
        app: "beamshare",
        os: "windows",
        label: "Windows Installer (.exe)",
        filename: "Beamshare-Windows-x64-Setup.exe",
        size: 3317498,
        recommended: true,
        url: BASE_DL + "Beamshare-Windows-x64-Setup.exe",
      },
      {
        app: "beamshare",
        os: "windows",
        label: "Windows MSI Package (.msi)",
        filename: "Beamshare-Windows-x64.msi",
        size: 4608000,
        recommended: false,
        url: BASE_DL + "Beamshare-Windows-x64.msi",
      },
      {
        app: "beamshare",
        os: "windows",
        label: "Windows Portable (.exe)",
        filename: "Beamshare-Windows-x64-Portable.exe",
        size: 9576448,
        recommended: false,
        url: BASE_DL + "Beamshare-Windows-x64-Portable.exe",
      },
      {
        app: "phonestream",
        os: "windows",
        label: "Windows Desktop (.exe)",
        filename: "PhoneStream-Windows-x64.exe",
        size: 8278528,
        recommended: true,
        url: BASE_DL + "PhoneStream-Windows-x64.exe",
      },
      {
        app: "beamshare",
        os: "linux",
        label: "Linux AppImage (.AppImage)",
        filename: "Beamshare-Linux-x64.AppImage",
        size: 88836600,
        recommended: true,
        url: BASE_DL + "Beamshare-Linux-x64.AppImage",
      },
      {
        app: "beamshare",
        os: "linux",
        label: "Debian / Ubuntu (.deb)",
        filename: "Beamshare-Linux-x64.deb",
        size: 5584576,
        recommended: false,
        url: BASE_DL + "Beamshare-Linux-x64.deb",
      },
      {
        app: "phonestream",
        os: "linux",
        label: "Linux Standalone Binary",
        filename: "PhoneStream-Linux-x64",
        size: 12389048,
        recommended: true,
        url: BASE_DL + "PhoneStream-Linux-x64",
      },
    ],
  };

  let allReleases = [STATIC_RELEASE];
  let activeRelease = STATIC_RELEASE;
  let selectedOs = detectUserOs();
  let lastFocusedEl = null;
  let toastTimer = null;

  const downloadPanel = document.getElementById("download-panel");
  const osTabs = Array.from(document.querySelectorAll(".os-tab"));
  const selectedOsName = document.getElementById("selected-os-name");
  const osTipText = document.getElementById("os-tip-text");
  const releaseUpdated = document.getElementById("release-updated");
  const releasePickerWrap = document.getElementById("release-picker-wrap");
  const releaseSelect = document.getElementById("release-select");
  const versionsTbody = document.getElementById("versions-tbody");
  const toastEl = document.getElementById("toast");

  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const menuClose = document.getElementById("menu-close");
  const drawer = document.getElementById("drawer-menu");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  const privacyModal = document.getElementById("privacy-modal");
  const privacyBackdrop = document.getElementById("privacy-backdrop");
  const privacyClose = document.getElementById("privacy-close");
  const privacyDone = document.getElementById("privacy-done-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");

  function detectUserOs() {
    const hashOs = (window.location.hash || "").replace("#", "").toLowerCase();
    if (hashOs === "android" || hashOs === "windows" || hashOs === "linux") {
      return hashOs;
    }
    const uaDataPlatform = (navigator.userAgentData && navigator.userAgentData.platform) || "";
    const ua = (navigator.userAgent || "").toLowerCase();
    const platform = (uaDataPlatform || navigator.platform || "").toLowerCase();
    if (ua.includes("android") || platform.includes("android")) return "android";
    if (ua.includes("linux") && !ua.includes("android")) return "linux";
    if (platform.includes("linux")) return "linux";
    return "windows";
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "—";
    const mb = bytes / (1024 * 1024);
    if (mb >= 100) return Math.round(mb) + " MB";
    if (mb >= 1) return mb.toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "Dec 2026";
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch (e) {
      return "Dec 2026";
    }
  }

  function classifyAsset(raw) {
    const name = raw.name || "";
    const lower = name.toLowerCase();
    let app = null;
    if (lower.startsWith("beamshare-")) app = "beamshare";
    else if (lower.startsWith("phonestream-")) app = "phonestream";
    else return null;

    let os = null;
    if (lower.includes("android") || lower.endsWith(".apk")) os = "android";
    else if (lower.includes("windows") || lower.endsWith(".exe") || lower.endsWith(".msi")) os = "windows";
    else if (lower.includes("linux") || lower.endsWith(".appimage") || lower.endsWith(".deb")) os = "linux";
    else return null;

    let label = name;
    let recommended = false;
    if (app === "beamshare" && os === "android") {
      label = "Android APK";
      recommended = true;
    } else if (app === "phonestream" && os === "android") {
      label = "Android APK (Background Service)";
      recommended = true;
    } else if (app === "beamshare" && lower.includes("setup")) {
      label = "Windows Installer (.exe)";
      recommended = true;
    } else if (app === "beamshare" && lower.endsWith(".msi")) {
      label = "Windows MSI Package (.msi)";
    } else if (app === "beamshare" && lower.includes("portable")) {
      label = "Windows Portable (.exe)";
    } else if (app === "phonestream" && os === "windows") {
      label = "Windows Desktop (.exe)";
      recommended = true;
    } else if (app === "beamshare" && lower.endsWith(".appimage")) {
      label = "Linux AppImage (.AppImage)";
      recommended = true;
    } else if (app === "beamshare" && lower.endsWith(".deb")) {
      label = "Debian / Ubuntu (.deb)";
    } else if (app === "phonestream" && os === "linux") {
      label = "Linux Standalone Binary";
      recommended = true;
    }

    return {
      app,
      os,
      label,
      filename: name,
      size: Number(raw.size) || 0,
      recommended,
      url: raw.browser_download_url || BASE_DL + encodeURIComponent(name),
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function downloadIconSvg() {
    return (
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
      '<polyline points="7 10 12 15 17 10"/>' +
      '<line x1="12" x2="12" y1="15" y2="3"/>' +
      "</svg>"
    );
  }

  function copyIconSvg() {
    return (
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>' +
      '<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>' +
      "</svg>"
    );
  }

  function phoneStreamMarkSvg() {
    return (
      '<span class="phonestream-mark" aria-hidden="true">' +
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect width="12" height="18" x="3" y="3" rx="2.5"/>' +
      '<path d="M9 17h.01"/>' +
      '<path d="M18.5 8.5a4.5 4.5 0 0 1 0 7"/>' +
      '<path d="M21.2 6a8 8 0 0 1 0 12"/>' +
      "</svg></span>"
    );
  }

  function sortAssets(list) {
    return list.slice().sort(function (a, b) {
      if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
  }

  function buildAppCard(options) {
    const { appKey, title, subtitle, badge, badgeClass, description, assets, isPrimary } = options;
    const sorted = sortAssets(assets);
    const primary = sorted[0];
    const extras = sorted.slice(1);
    const mark =
      appKey === "beamshare"
        ? '<img src="assets/beamshare-logo.png" alt="Beamshare icon" width="52" height="52" class="app-mark-img" />'
        : phoneStreamMarkSvg();

    const btnClass = isPrimary ? "btn btn-primary primary-download-btn" : "btn btn-secondary primary-download-btn";

    let primaryHtml = "";
    if (primary) {
      primaryHtml =
        '<div class="primary-download-box">' +
        '<a href="' +
        escapeHtml(primary.url) +
        '" class="' +
        btnClass +
        '" data-dl-name="' +
        escapeHtml(primary.filename) +
        '" rel="noopener noreferrer" id="dl-primary-' +
        escapeHtml(appKey) +
        '">' +
        '<span class="btn-dl-left">' +
        downloadIconSvg() +
        "<span>Download " +
        escapeHtml(primary.label) +
        "</span></span>" +
        '<span class="btn-dl-meta">' +
        escapeHtml(formatBytes(primary.size)) +
        "</span></a></div>";
    } else {
      primaryHtml =
        '<div class="primary-download-box">' +
        '<a href="' +
        REPO_URL +
        '/releases" target="_blank" rel="noopener noreferrer" class="btn btn-secondary primary-download-btn">View on GitHub Releases</a></div>';
    }

    let extrasHtml = "";
    if (extras.length > 0) {
      extrasHtml =
        '<div class="alt-formats">' +
        '<div class="alt-formats-label">Other ' +
        escapeHtml(OS_META[selectedOs].label) +
        " formats</div>" +
        extras
          .map(function (asset, idx) {
            return (
              '<div class="alt-row">' +
              '<div class="alt-row-info">' +
              '<div class="alt-row-title">' +
              escapeHtml(asset.label) +
              "</div>" +
              '<div class="alt-row-meta">' +
              escapeHtml(asset.filename) +
              " · " +
              escapeHtml(formatBytes(asset.size)) +
              "</div></div>" +
              '<div class="alt-row-actions">' +
              '<button type="button" class="copy-link-btn" data-copy-url="' +
              escapeHtml(asset.url) +
              '" title="Copy direct link" aria-label="Copy link for ' +
              escapeHtml(asset.filename) +
              '">' +
              copyIconSvg() +
              "</button>" +
              '<a href="' +
              escapeHtml(asset.url) +
              '" class="btn btn-sm btn-secondary" data-dl-name="' +
              escapeHtml(asset.filename) +
              '" rel="noopener noreferrer" id="dl-alt-' +
              escapeHtml(appKey) +
              "-" +
              idx +
              '">Download</a>' +
              "</div></div>"
            );
          })
          .join("") +
        "</div>";
    }

    const footCopyBtn = primary
      ? '<button type="button" class="text-link footer-link-btn" data-copy-url="' +
        escapeHtml(primary.url) +
        '">Copy direct link</button>'
      : "";

    return (
      '<article class="app-card' +
      (isPrimary ? " app-card-primary" : "") +
      '">' +
      '<div class="app-card-head">' +
      '<div class="app-identity">' +
      mark +
      "<div><h3>" +
      escapeHtml(title) +
      '</h3><p class="app-sub">' +
      escapeHtml(subtitle) +
      "</p></div></div>" +
      '<span class="tag ' +
      badgeClass +
      '">' +
      escapeHtml(badge) +
      "</span></div>" +
      '<p class="app-desc">' +
      escapeHtml(description) +
      "</p>" +
      primaryHtml +
      extrasHtml +
      '<div class="app-card-foot">' +
      "<span>" +
      escapeHtml(appKey === "beamshare" ? OS_META[selectedOs].beamReq : OS_META[selectedOs].streamReq) +
      "</span>" +
      footCopyBtn +
      "</div></article>"
    );
  }

  function renderDownloadPanel(animate) {
    const meta = OS_META[selectedOs];
    selectedOsName.textContent = meta.fullLabel;
    osTipText.textContent = meta.tip;
    releaseUpdated.textContent = formatDate(activeRelease.updatedAt);

    osTabs.forEach(function (tab) {
      const active = tab.dataset.os === selectedOs;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    const beamAssets = activeRelease.assets.filter(function (a) {
      return a.app === "beamshare" && a.os === selectedOs;
    });
    const streamAssets = activeRelease.assets.filter(function (a) {
      return a.app === "phonestream" && a.os === selectedOs;
    });

    const beamCard = buildAppCard({
      appKey: "beamshare",
      title: "Beamshare",
      subtitle: "Full app for " + meta.label,
      badge: "Recommended",
      badgeClass: "tag-recommended",
      description:
        "Complete offline wireless file sharing with Send & Receive, transfer history, and built-in Android File Access for browsing and streaming media.",
      assets: beamAssets,
      isPrimary: true,
    });

    const streamCard = buildAppCard({
      appKey: "phonestream",
      title: "PhoneStream",
      subtitle: "Standalone companion for " + meta.label,
      badge: "Optional",
      badgeClass: "tag-optional",
      description:
        selectedOs === "android"
          ? "Optional lightweight Android background service dedicated to browsing phone files and streaming media to your computer."
          : "Optional compact standalone desktop explorer for browsing your phone files and streaming videos, music, and photos over Wi-Fi.",
      assets: streamAssets,
      isPrimary: false,
    });

    downloadPanel.innerHTML = beamCard + streamCard;

    if (animate) {
      downloadPanel.classList.remove("is-switching");
      void downloadPanel.offsetWidth;
      downloadPanel.classList.add("is-switching");
    }
  }

  function renderVersionsTable() {
    const osOrder = { android: 0, windows: 1, linux: 2 };
    const appOrder = { beamshare: 0, phonestream: 1 };

    const rows = activeRelease.assets.slice().sort(function (a, b) {
      if (appOrder[a.app] !== appOrder[b.app]) return appOrder[a.app] - appOrder[b.app];
      if (osOrder[a.os] !== osOrder[b.os]) return osOrder[a.os] - osOrder[b.os];
      if (a.recommended !== b.recommended) return a.recommended ? -1 : 1;
      return a.label.localeCompare(b.label);
    });

    versionsTbody.innerHTML = rows
      .map(function (asset) {
        const isBeam = asset.app === "beamshare";
        const appName = isBeam ? "Beamshare" : "PhoneStream";
        const dotClass = isBeam ? "beam" : "stream";
        const osLabel = OS_META[asset.os] ? OS_META[asset.os].label : asset.os;
        return (
          "<tr>" +
          '<td><span class="cell-app"><span class="cell-dot ' +
          dotClass +
          '" aria-hidden="true"></span>' +
          escapeHtml(appName) +
          "</span></td>" +
          "<td>" +
          escapeHtml(osLabel) +
          "</td>" +
          "<td>" +
          escapeHtml(asset.label) +
          (asset.recommended ? ' <span class="tag tag-recommended" style="margin-left:6px">Best</span>' : "") +
          "</td>" +
          '<td class="cell-size">' +
          escapeHtml(formatBytes(asset.size)) +
          "</td>" +
          '<td class="col-action"><span class="table-dl-group">' +
          '<button type="button" class="copy-link-btn" data-copy-url="' +
          escapeHtml(asset.url) +
          '" title="Copy direct link" aria-label="Copy download link for ' +
          escapeHtml(asset.filename) +
          '">' +
          copyIconSvg() +
          "</button>" +
          '<a href="' +
          escapeHtml(asset.url) +
          '" class="btn btn-sm btn-secondary" data-dl-name="' +
          escapeHtml(asset.filename) +
          '" rel="noopener noreferrer">Download</a>' +
          "</span></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderReleasePicker() {
    if (allReleases.length <= 1) {
      releasePickerWrap.hidden = true;
      return;
    }
    releasePickerWrap.hidden = false;
    releaseSelect.innerHTML = allReleases
      .map(function (rel, idx) {
        return (
          '<option value="' +
          idx +
          '">' +
          escapeHtml(rel.name || rel.tag) +
          " (" +
          escapeHtml(formatDate(rel.updatedAt)) +
          ")</option>"
        );
      })
      .join("");
  }

  async function hydrateLiveReleases() {
    try {
      const res = await fetch(RELEASES_API, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) return;
      const payload = await res.json();
      if (!Array.isArray(payload) || payload.length === 0) return;

      const parsed = payload
        .map(function (rel) {
          const assets = (rel.assets || []).map(classifyAsset).filter(Boolean);
          if (assets.length === 0) return null;
          let latestUpdated = rel.published_at || rel.created_at || STATIC_RELEASE.updatedAt;
          (rel.assets || []).forEach(function (raw) {
            if (raw.updated_at && raw.updated_at > latestUpdated) {
              latestUpdated = raw.updated_at;
            }
          });
          return {
            tag: rel.tag_name || "latest",
            name: rel.name || rel.tag_name || "Release",
            updatedAt: latestUpdated,
            assets: assets,
          };
        })
        .filter(Boolean);

      if (parsed.length > 0) {
        allReleases = parsed;
        activeRelease = allReleases[0];
        renderReleasePicker();
        renderDownloadPanel(false);
        renderVersionsTable();
      }
    } catch (e) {
      // Keep verified static release catalog if offline or rate-limited
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2600);
  }

  function copyUrl(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(function () {
          showToast("Direct download link copied");
        })
        .catch(function () {
          fallbackCopy(url);
        });
    } else {
      fallbackCopy(url);
    }
  }

  function fallbackCopy(url) {
    const temp = document.createElement("textarea");
    temp.value = url;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand("copy");
      showToast("Direct download link copied");
    } catch (e) {
      showToast("Could not copy link");
    }
    document.body.removeChild(temp);
  }

  function updateThemeUi() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    themeLabel.textContent = dark ? "Light mode" : "Dark mode";
  }

  function openDrawer() {
    lastFocusedEl = document.activeElement;
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("modal-open");
    menuClose.focus();
  }

  function closeDrawer(restoreFocus) {
    if (drawer.hidden) return;
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    if (privacyModal.hidden) document.body.classList.remove("modal-open");
    if (restoreFocus && lastFocusedEl) lastFocusedEl.focus();
  }

  function openPrivacy() {
    closeDrawer(false);
    lastFocusedEl = lastFocusedEl || document.activeElement;
    privacyModal.hidden = false;
    privacyBackdrop.hidden = false;
    document.body.classList.add("modal-open");
    privacyClose.focus();
  }

  function closePrivacy() {
    if (privacyModal.hidden) return;
    privacyModal.hidden = true;
    privacyBackdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (window.location.hash === "#privacy") {
      history.replaceState(null, "", "#top");
    }
    if (lastFocusedEl) lastFocusedEl.focus();
  }

  // Event listeners
  osTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const next = tab.dataset.os;
      if (next && OS_META[next] && next !== selectedOs) {
        selectedOs = next;
        renderDownloadPanel(true);
      }
    });
  });

  releaseSelect.addEventListener("change", function () {
    const idx = Number(releaseSelect.value);
    if (allReleases[idx]) {
      activeRelease = allReleases[idx];
      renderDownloadPanel(true);
      renderVersionsTable();
    }
  });

  document.addEventListener("click", function (event) {
    const copyBtn = event.target.closest("[data-copy-url]");
    if (copyBtn) {
      copyUrl(copyBtn.getAttribute("data-copy-url"));
      return;
    }
    const privacyBtn = event.target.closest("[data-open-privacy]");
    if (privacyBtn) {
      openPrivacy();
      return;
    }
    const dlLink = event.target.closest("[data-dl-name]");
    if (dlLink) {
      showToast("Starting download: " + dlLink.getAttribute("data-dl-name"));
    }
    if (event.target.closest("[data-drawer-close]")) {
      closeDrawer(false);
    }
  });

  menuToggle.addEventListener("click", openDrawer);
  menuClose.addEventListener("click", function () {
    closeDrawer(true);
  });
  drawerBackdrop.addEventListener("click", function () {
    closeDrawer(true);
  });

  privacyClose.addEventListener("click", closePrivacy);
  privacyDone.addEventListener("click", closePrivacy);
  privacyBackdrop.addEventListener("click", closePrivacy);

  themeToggle.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("beamshare-web-theme", next);
    } catch (e) {}
    updateThemeUi();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!privacyModal.hidden) closePrivacy();
      else if (!drawer.hidden) closeDrawer(true);
    }
  });

  window.addEventListener(
    "scroll",
    function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    },
    { passive: true }
  );

  // Initial render
  updateThemeUi();
  renderDownloadPanel(false);
  renderVersionsTable();
  if (window.location.hash === "#privacy") {
    openPrivacy();
  }
  hydrateLiveReleases();
})();
