/* ==========================================================================
   FROST ICE CREAM — Storefront interactions
   ========================================================================== */

(function () {
    "use strict";

    document.documentElement.classList.add("js");

    /* ----------------------------------------------------------------------
       Offer countdown (independent from the template countdown plugin)
       ---------------------------------------------------------------------- */
    function initOfferCountdowns() {
        var counters = document.querySelectorAll(".offer-countdown[data-deadline]");
        if (!counters.length) {
            return;
        }

        var boxes = [];

        counters.forEach(function (counter) {
            var deadline = counter.getAttribute("data-deadline");
            var target = deadline ? new Date(deadline) : null;

            if (!target || isNaN(target.getTime())) {
                return;
            }

            var box = {
                root: counter,
                target: target,
                days: counter.querySelector('[data-unit="days"]'),
                hours: counter.querySelector('[data-unit="hours"]'),
                minutes: counter.querySelector('[data-unit="minutes"]'),
                seconds: counter.querySelector('[data-unit="seconds"]')
            };

            boxes.push(box);
            renderCountdown(box);
        });

        if (!boxes.length) {
            return;
        }

        window.setInterval(function () {
            boxes.forEach(renderCountdown);
        }, 1000);
    }

    function pad(value) {
        return String(Math.max(0, value)).padStart(2, "0");
    }

    function renderCountdown(box) {
        var diff = box.target.getTime() - Date.now();

        if (diff <= 0) {
            if (box.days) box.days.textContent = "00";
            if (box.hours) box.hours.textContent = "00";
            if (box.minutes) box.minutes.textContent = "00";
            if (box.seconds) box.seconds.textContent = "00";

            // Hide the offer section as soon as its end date passes. When several
            // offers are rotating, keep the section because the others are still
            // active; expired offers are filtered out on the next page load.
            if (!box.expired && box.root.getAttribute("data-expires") === "1") {
                box.expired = true;
                var section = box.root.closest(".cart-banner");
                var slider = section ? section.querySelector(".offer-sliders") : null;
                var offerCount = slider ? parseInt(slider.getAttribute("data-offer-count") || "1", 10) : 1;

                if (section && offerCount <= 1) {
                    section.style.display = "none";
                    section.setAttribute("aria-hidden", "true");
                }
            }

            return;
        }

        var totalSeconds = Math.floor(diff / 1000);
        var days = Math.floor(totalSeconds / 86400);
        var hours = Math.floor((totalSeconds % 86400) / 3600);
        var minutes = Math.floor((totalSeconds % 3600) / 60);
        var seconds = totalSeconds % 60;

        if (box.days) box.days.textContent = pad(days);
        if (box.hours) box.hours.textContent = pad(hours);
        if (box.minutes) box.minutes.textContent = pad(minutes);
        if (box.seconds) box.seconds.textContent = pad(seconds);
    }

    /* ----------------------------------------------------------------------
       Soft reveal on scroll
       ---------------------------------------------------------------------- */
    function initReveal() {
        var items = document.querySelectorAll(".reveal-up");
        if (!items.length) {
            return;
        }

        if (!("IntersectionObserver" in window)) {
            items.forEach(function (item) {
                item.classList.add("is-visible");
            });
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: "0px 0px -40px 0px"
        });

        items.forEach(function (item) {
            observer.observe(item);
        });
    }

    /* ----------------------------------------------------------------------
       Small niceties
       ---------------------------------------------------------------------- */
    function initSearchOverlay() {
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                var searchArea = document.querySelector(".search-area.search-active");
                if (searchArea) {
                    searchArea.classList.remove("search-active");
                }
            }
        });
    }

    function initSmoothAnchors() {
        document.querySelectorAll('a[href^="#"]').forEach(function (link) {
            link.addEventListener("click", function (event) {
                var hash = link.getAttribute("href");
                if (!hash || hash === "#") {
                    return;
                }

                var target = document.querySelector(hash);
                if (!target) {
                    return;
                }

                event.preventDefault();
                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        });
    }

    function initBrokenImages() {
        document.querySelectorAll("img").forEach(function (image) {
            image.addEventListener("error", function () {
                image.classList.add("image-error");
            });
        });
    }

    /* ----------------------------------------------------------------------
       Homepage hero background slider
       ---------------------------------------------------------------------- */
    function initHeroSlider() {
        var slider = document.querySelector("[data-hero-slides]");
        if (!slider) {
            return;
        }

        var slides = Array.prototype.slice.call(slider.querySelectorAll(".hero-slide"));
        var dots = Array.prototype.slice.call(document.querySelectorAll("[data-hero-dot]"));
        var hero = slider.closest(".home-hero");

        if (slides.length < 2 || !hero || !dots.length) {
            return;
        }

        var current = 0;
        var timer = null;
        var delay = 6000;
        var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function show(index) {
            current = (index + slides.length) % slides.length;

            slides.forEach(function (slide, slideIndex) {
                slide.classList.toggle("is-active", slideIndex === current);
            });

            dots.forEach(function (dot, dotIndex) {
                var active = dotIndex === current;
                dot.classList.toggle("is-active", active);
                dot.setAttribute("aria-selected", active ? "true" : "false");
                dot.setAttribute("tabindex", active ? "0" : "-1");
            });
        }

        function stop() {
            if (timer !== null) {
                window.clearInterval(timer);
                timer = null;
            }
        }

        function start() {
            if (reduceMotion || document.hidden) {
                return;
            }

            stop();
            timer = window.setInterval(function () {
                show(current + 1);
            }, delay);
        }

        dots.forEach(function (dot) {
            dot.addEventListener("click", function () {
                show(parseInt(dot.getAttribute("data-hero-dot"), 10) || 0);
                start();
            });
        });

        var dotsWrap = document.querySelector(".hero-slide-dots");

        if (dotsWrap) {
            dotsWrap.addEventListener("keydown", function (event) {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                    return;
                }

                event.preventDefault();
                show(current + (event.key === "ArrowRight" ? 1 : -1));
                dots[current].focus();
                start();
            });
        }

        hero.addEventListener("mouseenter", stop);
        hero.addEventListener("mouseleave", start);
        hero.addEventListener("focusin", stop);
        hero.addEventListener("focusout", start);

        var touchStartX = null;
        var touchStartY = null;

        hero.addEventListener("touchstart", function (event) {
            if (event.touches.length !== 1) {
                return;
            }

            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
        }, { passive: true });

        hero.addEventListener("touchend", function (event) {
            if (touchStartX === null) {
                return;
            }

            var touch = event.changedTouches[0];
            var deltaX = touch.clientX - touchStartX;
            var deltaY = touch.clientY - touchStartY;

            touchStartX = null;
            touchStartY = null;

            if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) {
                return;
            }

            show(current + (deltaX < 0 ? 1 : -1));
            start();
        }, { passive: true });

        document.addEventListener("visibilitychange", function () {
            if (document.hidden) {
                stop();
            } else {
                start();
            }
        });

        show(0);
        start();
    }

    /* ----------------------------------------------------------------------
       Mobile navigation drawer
       ---------------------------------------------------------------------- */
    function initMobileDrawer() {
        var drawer = document.getElementById("mobileMenuDrawer");
        var backdrop = document.getElementById("mobileMenuBackdrop");
        var toggle = document.getElementById("mobileMenuToggle");
        var closeBtn = document.getElementById("mobileMenuClose");

        if (!drawer || !backdrop || !toggle) {
            return;
        }

        var isMobile = function () {
            return window.innerWidth <= 991.98;
        };

        var lastFocused = null;
        var closeTimer = null;

        function openDrawer() {
            if (!isMobile() || drawer.classList.contains("is-open")) {
                return;
            }

            lastFocused = document.activeElement;
            window.clearTimeout(closeTimer);

            backdrop.hidden = false;
            // Force a frame so the fade-in transition can play.
            void backdrop.offsetWidth;

            backdrop.classList.add("is-visible");
            drawer.classList.add("is-open");
            drawer.setAttribute("aria-hidden", "false");
            toggle.setAttribute("aria-expanded", "true");
            document.body.classList.add("mobile-drawer-open");

            if (closeBtn) {
                closeBtn.focus({ preventScroll: true });
            }
        }

        function closeDrawer() {
            if (!drawer.classList.contains("is-open")) {
                return;
            }

            drawer.classList.remove("is-open");
            drawer.setAttribute("aria-hidden", "true");
            toggle.setAttribute("aria-expanded", "false");
            backdrop.classList.remove("is-visible");
            document.body.classList.remove("mobile-drawer-open");

            closeTimer = window.setTimeout(function () {
                if (!drawer.classList.contains("is-open")) {
                    backdrop.hidden = true;
                }
            }, 320);

            if (lastFocused && typeof lastFocused.focus === "function") {
                lastFocused.focus({ preventScroll: true });
            }
        }

        toggle.addEventListener("click", function () {
            if (drawer.classList.contains("is-open")) {
                closeDrawer();
            } else {
                openDrawer();
            }
        });

        if (closeBtn) {
            closeBtn.addEventListener("click", closeDrawer);
        }

        backdrop.addEventListener("click", closeDrawer);

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                closeDrawer();
            }
        });

        window.addEventListener("resize", function () {
            if (!isMobile()) {
                closeDrawer();
            }
        });

        // Close the drawer after choosing a destination. tel: links keep the
        // drawer open so the browser can hand the tap straight to the dialer.
        drawer.querySelectorAll("a[href]").forEach(function (link) {
            link.addEventListener("click", function () {
                if (link.getAttribute("href").indexOf("tel:") === 0) {
                    return;
                }
                closeDrawer();
            });
        });

        // Accordion submenu (menu categories).
        drawer.querySelectorAll(".mobile-menu-parent").forEach(function (parent) {
            parent.addEventListener("click", function () {
                var group = parent.closest(".mobile-menu-group");
                if (!group) {
                    return;
                }

                var isOpen = group.classList.toggle("is-open");
                parent.setAttribute("aria-expanded", isOpen ? "true" : "false");
            });
        });

        // Keep keyboard focus inside the open drawer.
        drawer.addEventListener("keydown", function (event) {
            if (event.key !== "Tab") {
                return;
            }

            var focusables = drawer.querySelectorAll("a[href], button:not([disabled])");
            if (!focusables.length) {
                return;
            }

            var first = focusables[0];
            var last = focusables[focusables.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
    }

    /* ----------------------------------------------------------------------
       Mobile logo opens the navigation drawer
       ---------------------------------------------------------------------- */
    function initMobileLogoMenu() {
        var logoLink = document.querySelector(".site-logo .brand-logo");
        if (!logoLink) {
            return;
        }

        logoLink.addEventListener("click", function (event) {
            if (window.innerWidth > 991.98) {
                return;
            }

            var toggle = document.getElementById("mobileMenuToggle");
            if (!toggle) {
                return;
            }

            event.preventDefault();
            toggle.click();
        });
    }

    /* ----------------------------------------------------------------------
       Delivery apps picker (product pages)
       ---------------------------------------------------------------------- */
    function initDeliveryModal() {
        var modal = document.getElementById("deliveryModal");
        var openers = document.querySelectorAll("[data-delivery-open]");

        if (!modal || !openers.length) {
            return;
        }

        var lastFocused = null;

        function openModal(event) {
            if (event) {
                event.preventDefault();
            }

            lastFocused = document.activeElement;
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            document.body.classList.add("delivery-modal-open");

            var firstApp = modal.querySelector(".delivery-app");
            if (firstApp) {
                firstApp.focus({ preventScroll: true });
            }
        }

        function closeModal() {
            modal.classList.remove("is-open");
            modal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("delivery-modal-open");

            if (lastFocused && typeof lastFocused.focus === "function") {
                lastFocused.focus({ preventScroll: true });
            }
        }

        openers.forEach(function (opener) {
            opener.addEventListener("click", openModal);
        });

        modal.querySelectorAll("[data-delivery-close]").forEach(function (closer) {
            closer.addEventListener("click", closeModal);
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && modal.classList.contains("is-open")) {
                closeModal();
            }
        });
    }

    function boot() {
        initOfferCountdowns();
        initReveal();
        initSearchOverlay();
        initSmoothAnchors();
        initBrokenImages();
        initHeroSlider();
        initMobileDrawer();
        initMobileLogoMenu();
        initDeliveryModal();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
