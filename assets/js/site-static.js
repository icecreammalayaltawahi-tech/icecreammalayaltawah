/* ==========================================================================
   Static export helpers: contact/newsletter forms and menu search.
   The site is fully static, so forms open the visitor's email application.
   ========================================================================== */
(function () {
    "use strict";

    var config = window.ICEKREAM_SITE || {};

    function openMail(subject, body) {
        var email = String(config.email || "").trim();
        if (!email) {
            return false;
        }

        var href = "mailto:" + encodeURIComponent(email)
            + "?subject=" + encodeURIComponent(subject)
            + "&body=" + encodeURIComponent(body);

        window.location.href = href;
        return true;
    }

    function showAlert(container, type, message) {
        if (!container) {
            return;
        }

        var alert = container.querySelector(".site-alert[data-static-alert]");
        if (!alert) {
            alert = document.createElement("div");
            alert.className = "site-alert " + type;
            alert.setAttribute("data-static-alert", "");
            alert.setAttribute("role", "status");
            var icon = document.createElement("i");
            icon.className = type === "success" ? "fas fa-check-circle" : "fas fa-exclamation-circle";
            icon.setAttribute("aria-hidden", "true");
            var text = document.createElement("span");
            alert.appendChild(icon);
            alert.appendChild(text);
            container.insertBefore(alert, container.querySelector("form") || container.firstChild);
        }

        alert.className = "site-alert " + type;
        var node = alert.querySelector("span") || alert;
        node.textContent = message;
    }

    function showToast(message) {
        var toast = document.querySelector(".static-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.className = "static-toast";
            toast.setAttribute("role", "status");
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("is-visible");
        window.clearTimeout(showToast.timer);
        showToast.timer = window.setTimeout(function () {
            toast.classList.remove("is-visible");
        }, 7000);
    }

    function initContactForm() {
        var form = document.querySelector("[data-static-contact]");
        if (!form) {
            return;
        }

        var wrap = form.closest(".contact-form-wrap") || form.parentNode;

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            var captchaBox = form.querySelector(".captcha-box");
            var targetNode = captchaBox ? captchaBox.querySelector(".captcha-prompt b") : null;
            var target = targetNode ? targetNode.textContent.trim() : "";
            var checked = form.querySelector('input[name="captcha"]:checked');
            var captchaError = captchaBox ? captchaBox.querySelector(".captcha-error") : null;

            if (target && checked) {
                var answer = checked.closest("label") ? checked.closest("label").textContent : "";
                if (answer.indexOf(target) === -1) {
                    if (!captchaError) {
                        captchaError = document.createElement("span");
                        captchaError.className = "captcha-error";
                        captchaBox.appendChild(captchaError);
                    }
                    captchaError.textContent = "الإجابة غير صحيحة، حاول مرة أخرى.";
                    checked.focus();
                    return;
                }
                if (captchaError) {
                    captchaError.textContent = "";
                }
            }

            var data = new FormData(form);
            var lines = [
                "استفسار جديد من موقع " + (config.name || ""),
                "",
                "الاسم: " + (data.get("name") || ""),
                "رقم الجوال: " + (data.get("phone") || "غير مذكور"),
                "الموضوع: " + (data.get("subject") || "استفسار عام"),
                "",
                String(data.get("message") || "")
            ];

            var whatsapp = String(config.whatsapp || "").replace(/\D/g, "");
            if (whatsapp) {
                var waHref = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(lines.join("\n"));
                window.open(waHref, "_blank", "noopener");
                showAlert(wrap, "success", "تم فتح واتساب ورسالتك جاهزة للإرسال.");
                form.reset();
                return;
            }

            var subject = "رسالة من الموقع: " + (data.get("subject") || "");
            if (openMail(subject, lines.join("\n"))) {
                showAlert(
                    wrap,
                    "success",
                    "تم تجهيز رسالتك في تطبيق البريد الإلكتروني. إذا لم يفتح تلقائياً، راسلنا على " + (config.email || "")
                );
                form.reset();
            } else {
                showAlert(wrap, "error", "تعذر فتح واتساب أو البريد. راسلنا مباشرة على " + (config.phone || ""));
            }
        });
    }

    function initNewsletterForm() {
        var form = document.querySelector("[data-static-newsletter]");
        if (!form) {
            return;
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            var input = form.querySelector('input[name="email"]');
            var email = input ? input.value.trim() : "";
            var body = "أرغب في الاشتراك في النشرة البريدية لموقع " + (config.name || "") + ".\n\n"
                + "البريد الإلكتروني: " + email;

            if (openMail("اشتراك في النشرة البريدية - " + (config.name || ""), body)) {
                showToast("تم تجهيز رسالة الاشتراك في تطبيق البريد الإلكتروني.");
                if (input) {
                    input.value = "";
                }
            } else {
                showToast("تعذر تجهيز رسالة الاشتراك. راسلنا عبر واتساب.");
            }
        });
    }

    function normalize(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, "")
            .replace(/[أإآ]/g, "ا")
            .replace(/ى/g, "ي")
            .replace(/ة/g, "ه")
            .replace(/\s+/g, " ")
            .trim();
    }

    function initShareLinks() {
        var links = document.querySelectorAll('a[href^="https://wa.me/?text="]');
        Array.prototype.forEach.call(links, function (link) {
            var prefix = "https://wa.me/?text=";
            var href = link.getAttribute("href") || "";
            var text;

            try {
                text = decodeURIComponent(href.slice(prefix.length));
            } catch (error) {
                return;
            }

            if (!text || text.indexOf(window.location.href) !== -1) {
                return;
            }

            link.href = prefix + encodeURIComponent(text + " - " + window.location.href);
        });
    }

    function initMenuSearch() {        var form = document.querySelector(".menu-search");
        if (!form) {
            return;
        }

        var input = form.querySelector('input[name="q"]');
        var cards = Array.prototype.slice.call(document.querySelectorAll(".menu-page .single-product-item"));
        if (!input || !cards.length) {
            return;
        }

        var grid = cards[0].parentNode.parentNode;
        var empty = null;

        function ensureEmpty() {
            if (empty) {
                return empty;
            }

            empty = document.createElement("div");
            empty.className = "col-12 menu-search-empty";
            empty.innerHTML = '<div class="empty-state">'
                + '<i class="fas fa-birthday-cake"></i>'
                + '<h3>لا توجد نتائج مطابقة</h3>'
                + '<p>جرّب كلمة بحث أخرى أو استعرض كل النكهات.</p>'
                + '<a href="#" class="boxed-btn" data-clear-menu-search>عرض كل المنتجات</a>'
                + '</div>';
            grid.appendChild(empty);

            empty.querySelector("[data-clear-menu-search]").addEventListener("click", function (event) {
                event.preventDefault();
                input.value = "";
                applyFilter("");
                updateUrl("");
                input.focus();
            });

            return empty;
        }

        function applyFilter(query) {
            var needle = normalize(query);
            var visible = 0;

            cards.forEach(function (card) {
                var wrapper = card.parentNode;
                var haystack = normalize(card.textContent);
                var match = !needle || haystack.indexOf(needle) !== -1;
                wrapper.style.display = match ? "" : "none";
                if (match) {
                    visible += 1;
                }
            });

            if (needle && visible === 0) {
                ensureEmpty().style.display = "";
            } else if (empty) {
                empty.style.display = "none";
            }
        }

        function updateUrl(query) {
            if (!window.history || !window.history.replaceState) {
                return;
            }

            var url = new URL(window.location.href);
            if (query) {
                url.searchParams.set("q", query);
            } else {
                url.searchParams.delete("q");
            }
            window.history.replaceState({}, "", url.toString());
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            applyFilter(input.value);
            updateUrl(input.value.trim());
        });

        var initial = new URL(window.location.href).searchParams.get("q") || "";
        if (initial) {
            input.value = initial;
            applyFilter(initial);
        }
    }

    function boot() {
        initContactForm();
        initNewsletterForm();
        initShareLinks();
        initMenuSearch();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();