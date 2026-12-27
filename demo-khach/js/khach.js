/* ============================================================
   NetWiz — JavaScript dùng chung cho mọi trang
   - Chèn navbar (#site-header) và footer (#site-footer)
   - Đổi sáng/tối, lưu localStorage khóa "netwiz-theme"
   - Đánh dấu link điều hướng của trang hiện tại
   - mockApi: lớp dữ liệu giả bọc localStorage dùng chung
   ============================================================ */
(function () {
  "use strict";

  var THEME_KEY = "netwiz-theme";

  /* Áp dụng giao diện đã lưu ngay khi nạp script để tránh nhấp nháy */
  try {
    var savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  } catch (e) { /* localStorage bị chặn: dùng giao diện sáng mặc định */ }

  /* ---------- mockApi: dữ liệu giả trên localStorage ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  window.mockApi = {
    /* Lấy một giá trị theo khóa, trả fallback nếu chưa có */
    get: function (key, fallback) {
      return read(key, fallback === undefined ? null : fallback);
    },
    /* Lưu một giá trị theo khóa */
    set: function (key, value) {
      return write(key, value);
    },
    /* Lấy danh sách (mảng) theo khóa, mặc định mảng rỗng */
    list: function (key) {
      var value = read(key, []);
      return Array.isArray(value) ? value : [];
    },
    /* Thêm một mục vào danh sách, tự gắn id và thời gian tạo */
    add: function (key, item) {
      var items = window.mockApi.list(key);
      var record = Object.assign({}, item, {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        createdAt: new Date().toISOString()
      });
      items.push(record);
      write(key, items);
      return record;
    },
    /* Xóa một mục khỏi danh sách theo id */
    remove: function (key, id) {
      var items = window.mockApi.list(key).filter(function (item) {
        return item.id !== id;
      });
      write(key, items);
      return items;
    }
  };

  /* ---------- Navbar & footer dùng chung ---------- */
  var NAV_ITEMS = [
    { href: "index.html", label: "Trang chủ" },
    { href: "student-packet-sim.html", label: "Mô phỏng gói tin" },
    { href: "student-topology-editor.html", label: "Vẽ tô pô" },
    { href: "student-protocol-flashcards.html", label: "Flashcard" },
    { href: "visitor-topic-feedback.html", label: "Góp ý" },
    { href: "../index.html", label: "Đăng nhập" }
  ];

  var LOGO_SVG =
    '<svg width="34" height="34" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
    '<circle cx="24" cy="10" r="5" fill="#2fd3b8"/>' +
    '<circle cx="9" cy="36" r="5" fill="#5b94f0"/>' +
    '<circle cx="39" cy="36" r="5" fill="#5b94f0"/>' +
    '<path d="M24 15 L11 32 M24 15 L37 32 M14 36 L34 36" stroke="#bcd4ff" stroke-width="2.5"/>' +
    "</svg>";

  function currentPage() {
    var path = window.location.pathname.split("/").pop();
    return path === "" ? "index.html" : path;
  }

  function buildHeader() {
    var host = document.getElementById("site-header");
    if (!host) return;
    var page = currentPage();
    var links = NAV_ITEMS.map(function (item) {
      var active = item.href === page;
      return (
        '<li><a href="' + item.href + '"' +
        (active ? ' class="active" aria-current="page"' : "") +
        ">" + item.label + "</a></li>"
      );
    }).join("");

    host.className = "site-header";
    host.innerHTML =
      '<div class="container navbar">' +
      '<a class="brand" href="index.html">' + LOGO_SVG +
      "<span>NetWiz<small>Học Mạng máy tính</small></span></a>" +
      '<ul class="nav-links">' + links + "</ul>" +
      '<button type="button" class="theme-toggle" id="theme-toggle" aria-pressed="false"></button>' +
      "</div>";

    var toggle = document.getElementById("theme-toggle");
    function paintToggle() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      toggle.textContent = dark ? "☀ Sáng" : "☾ Tối";
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối");
    }
    paintToggle();
    toggle.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      var next = dark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* bỏ qua */ }
      paintToggle();
    });
  }

  function buildFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    var year = new Date().getFullYear();
    host.className = "site-footer";
    host.innerHTML =
      '<div class="container footer-inner">' +
      "<div>" +
      "<p><strong>NetWiz</strong> — Hệ thống hỗ trợ giảng dạy và học tập môn Mạng máy tính</p>" +
      "<p>Bài tập lớn CSE122 · Đề BTL-23 · Nhóm Three King of Web</p>" +
      "<p>Lý Trọng Đàn (nhóm trưởng) · Lê Xuân Thành · Phạm Thanh Sơn</p>" +
      "</div>" +
      '<nav aria-label="Liên kết chân trang"><ul class="footer-links">' +
      '<li><a href="index.html">Trang chủ</a></li>' +
      '<li><a href="visitor-packet-preview.html">Xem mô phỏng mẫu TCP/IP</a></li>' +
      '<li><a href="student-topology-editor.html">Vẽ sơ đồ tô pô</a></li>' +
      '<li><a href="visitor-topic-feedback.html">Góp ý chủ đề</a></li>' +
      "</ul></nav>" +
      "<div><p>© " + year + " Three King of Web</p>" +
      "<p>Dữ liệu demo lưu trên trình duyệt của bạn.</p></div>" +
      "</div>";
  }

  function init() {
    buildHeader();
    buildFooter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
