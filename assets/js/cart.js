/* ==========================================================================
   ICEKREAM — client side order basket.
   No payment gateway: the basket is only used to compose a WhatsApp order or
   to hand the customer off to a delivery app.
   ========================================================================== */

(function () {
    "use strict";

    var STORAGE_KEY = "icekream_cart_v1";
    var config = window.ICEKREAM_CART || {};
    var items = readCart();

    function readCart() {
        try {
            var raw = window.localStorage.getItem(STORAGE_KEY);
            var parsed = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(parsed)) {
                return [];
            }

            return parsed.filter(function (item) {
                return item && item.productId && item.price !== undefined;
            }).map(function (item) {
                return {
                    key: String(item.key || (item.productId + ":" + (item.variantId || 0))),
                    productId: item.productId,
                    productName: String(item.productName || "منتج"),
                    productUrl: String(item.productUrl || "#"),
                    variantId: item.variantId || 0,
                    variantName: String(item.variantName || ""),
                    price: Math.round(Number(item.price) || 0),
                    qty: Math.max(1, Math.min(99, parseInt(item.qty, 10) || 1))
                };
            });
        } catch (error) {
            return [];
        }
    }

    function saveCart() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (error) {
            // Private browsing may block storage; the basket still works in memory.
        }
    }

    function money(value) {
        return Math.round(Number(value || 0)).toLocaleString("en-US", { maximumFractionDigits: 0 });
    }

    function escapeHtml(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function absoluteUrl(value) {
        var url = String(value || "").trim();
        if (!url || url === "#") { return ""; }
        try { return new URL(url, document.baseURI).href; } catch (error) { return url; }
    }

    function cleanUrl(value) {
        var url = String(value || "").trim();

        if (!url || url === "#") {
            return "";
        }

        return url.split("?")[0].split("#")[0];
    }

    function inquiryText() {
        return config.whatsappInquiry || "مرحبا ايسكريم ملاي التواهي، أرغب بالاستفسار عن القائمة والطلب.";
    }

    function total() {
        return items.reduce(function (sum, item) {
            return sum + item.price * item.qty;
        }, 0);
    }

    function itemCount() {
        return items.reduce(function (sum, item) {
            return sum + item.qty;
        }, 0);
    }

    function addItem(item) {
        var existing = items.find(function (entry) {
            return entry.key === item.key;
        });

        if (existing) {
            existing.qty = Math.min(99, existing.qty + item.qty);
        } else {
            items.push(item);
        }

        saveCart();
        render();
    }

    function changeQty(index, amount) {
        var item = items[index];
        if (!item) {
            return;
        }

        item.qty += amount;
        if (item.qty <= 0) {
            items.splice(index, 1);
        } else {
            item.qty = Math.min(99, item.qty);
        }

        saveCart();
        render();
    }

    function removeItem(index) {
        items.splice(index, 1);
        saveCart();
        render();
    }

    function clearCart() {
        items = [];
        saveCart();
        render();
    }

    function orderText() {
        var lines = [config.whatsappPrefix || "مرحبا ايسكريم ملاي التواهي، أرغب بطلب التالي من السلة:"];

        if (!items.length) {
            lines.push("(السلة فارغة حالياً)");
            return lines.join("\n");
        }

        var groups = [];
        var groupMap = {};

        items.forEach(function (item) {
            var productUrl = cleanUrl(item.productUrl);
            var key = productUrl || String(item.productName || "").trim().toLowerCase();
            if (!groupMap[key]) {
                groupMap[key] = { url: productUrl, items: [] };
                groups.push(groupMap[key]);
            }
            groupMap[key].items.push(item);
        });

        groups.forEach(function (group) {
            group.items.forEach(function (item) {
                // Include the chosen package so the shop knows which cup/box was ordered.
                var label = item.productName + (item.variantName ? " - " + item.variantName : "");
                lines.push("• " + label + " × " + item.qty + " — " + money(item.price * item.qty) + " ر.ي");
            });

            if (group.url) {
                lines.push("  " + group.url);
            }
        });

        lines.push("الإجمالي: " + money(total()) + " ر.ي");
        return lines.join("\n");
    }

    function whatsappHref(text) {
        var digits = String(config.whatsappDigits || "").replace(/\D/g, "");
        if (!digits) {
            return "#";
        }

        return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
    }

    function renderItems() {
        var container = document.querySelector("[data-cart-items]");
        var empty = document.querySelector("[data-cart-empty]");
        if (!container) {
            return;
        }

        if (empty) {
            empty.classList.toggle("is-hidden", items.length > 0);
        }

        if (!items.length) {
            container.innerHTML = "";
            return;
        }

        container.innerHTML = items.map(function (item, index) {
            var variant = item.variantName
                ? '<span class="cart-item-variant">' + escapeHtml(item.variantName) + '</span>'
                : '';

            return '' +
                '<div class="cart-item">' +
                    '<div class="cart-item-main">' +
                        '<div class="cart-item-name">' + escapeHtml(item.productName) + '</div>' +
                        variant +
                        '<span class="cart-item-price">' + money(item.price * item.qty) + ' ر.ي</span>' +
                        '<div class="cart-item-actions">' +
                            '<div class="qty-stepper">' +
                                '<button type="button" data-item-minus="' + index + '" aria-label="تقليل الكمية">−</button>' +
                                '<span>' + item.qty + '</span>' +
                                '<button type="button" data-item-plus="' + index + '" aria-label="زيادة الكمية">+</button>' +
                            '</div>' +
                            '<button type="button" class="cart-item-remove" data-item-remove="' + index + '">إزالة</button>' +
                        '</div>' +
                    '</div>' +
                '</div>';
        }).join("");
    }

    function render() {
        var count = itemCount();

        document.querySelectorAll("[data-cart-count]").forEach(function (badge) {
            badge.textContent = String(count);
            badge.classList.toggle("is-hidden", count === 0);
        });

        var totalNode = document.querySelector("[data-cart-total]");
        if (totalNode) {
            totalNode.textContent = money(total());
        }

        var whatsappText = items.length ? orderText() : inquiryText();

        var whatsappLink = document.querySelector("[data-cart-whatsapp]");
        if (whatsappLink && config.whatsappDigits) {
            whatsappLink.href = whatsappHref(whatsappText);
        }

        var quickWhatsappLink = document.querySelector("[data-quick-whatsapp]");
        if (quickWhatsappLink && config.whatsappDigits) {
            quickWhatsappLink.href = whatsappHref(whatsappText);
        }

        renderItems();
    }

    /* ----------------------------------------------------------------------
       Cart drawer
       ---------------------------------------------------------------------- */
    function initDrawer() {
        var drawer = document.getElementById("cartDrawer");
        var openers = document.querySelectorAll("[data-cart-open]");
        var closers = drawer ? drawer.querySelectorAll("[data-cart-close]") : [];
        var lastFocused = null;
        var confirmModal = document.getElementById("confirmClearCartModal");
        var confirmFocusReturn = null;

        if (!drawer || !openers.length) {
            return;
        }

        function confirmIsOpen() {
            return !!confirmModal && confirmModal.classList.contains("is-open");
        }

        function openConfirm(trigger) {
            if (!confirmModal || !items.length) {
                return;
            }

            confirmFocusReturn = trigger || document.activeElement;
            confirmModal.classList.add("is-open");
            confirmModal.setAttribute("aria-hidden", "false");
            document.body.classList.add("confirm-modal-open");

            var cancelButton = confirmModal.querySelector(".confirm-modal-dialog [data-confirm-close]");
            if (cancelButton) {
                cancelButton.focus({ preventScroll: true });
            }
        }

        function closeConfirm() {
            if (!confirmIsOpen()) {
                return;
            }

            confirmModal.classList.remove("is-open");
            confirmModal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("confirm-modal-open");

            if (confirmFocusReturn && typeof confirmFocusReturn.focus === "function") {
                confirmFocusReturn.focus({ preventScroll: true });
            }
            confirmFocusReturn = null;
        }

        function open(event) {
            if (event) {
                event.preventDefault();
            }

            lastFocused = document.activeElement;
            drawer.classList.add("is-open");
            drawer.setAttribute("aria-hidden", "false");
            document.body.classList.add("cart-drawer-open");

            var closeButton = drawer.querySelector(".cart-drawer-close");
            if (closeButton) {
                closeButton.focus({ preventScroll: true });
            }
        }

        function close(event) {
            // The confirmation popup must be dismissed before the cart drawer.
            if (confirmIsOpen()) {
                if (event) {
                    event.preventDefault();
                }
                return;
            }

            var link = event ? event.target.closest("a[href]") : null;
            var navigates = link && link.getAttribute("href") && link.getAttribute("href") !== "#";

            if (event && !navigates) {
                event.preventDefault();
            }

            if (!drawer.classList.contains("is-open")) {
                return;
            }

            drawer.classList.remove("is-open");
            drawer.setAttribute("aria-hidden", "true");
            document.body.classList.remove("cart-drawer-open");

            if (lastFocused && typeof lastFocused.focus === "function") {
                lastFocused.focus({ preventScroll: true });
            }
        }

        openers.forEach(function (opener) {
            opener.addEventListener("click", open);
        });

        closers.forEach(function (closer) {
            closer.addEventListener("click", close);
        });

        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape") {
                return;
            }

            if (confirmIsOpen()) {
                event.preventDefault();
                closeConfirm();
                return;
            }

            if (drawer.classList.contains("is-open")) {
                close();
            }
        });

        var itemsContainer = drawer.querySelector("[data-cart-items]");
        if (itemsContainer) {
            itemsContainer.addEventListener("click", function (event) {
                var minus = event.target.closest("[data-item-minus]");
                var plus = event.target.closest("[data-item-plus]");
                var remove = event.target.closest("[data-item-remove]");

                if (minus) {
                    changeQty(parseInt(minus.getAttribute("data-item-minus"), 10), -1);
                } else if (plus) {
                    changeQty(parseInt(plus.getAttribute("data-item-plus"), 10), 1);
                } else if (remove) {
                    removeItem(parseInt(remove.getAttribute("data-item-remove"), 10));
                }
            });
        }

        var clearButton = drawer.querySelector("[data-cart-clear]");
        if (clearButton) {
            clearButton.addEventListener("click", function () {
                openConfirm(this);
            });
        }

        if (confirmModal) {
            confirmModal.querySelectorAll("[data-confirm-close]").forEach(function (closer) {
                closer.addEventListener("click", function (event) {
                    event.preventDefault();
                    closeConfirm();
                });
            });

            var confirmAccept = confirmModal.querySelector("[data-confirm-accept]");
            if (confirmAccept) {
                confirmAccept.addEventListener("click", function () {
                    clearCart();
                    closeConfirm();
                });
            }
        }

        // Once the customer sends the order, the local basket is no longer needed.
        var cartWhatsapp = drawer.querySelector("[data-cart-whatsapp]");
        if (cartWhatsapp) {
            cartWhatsapp.addEventListener("click", function () {
                var href = this.href;
                clearCart();
                // Keep the captured order text for this navigation only.
                this.href = href;
                close();
            });
        }

        var cartDelivery = drawer.querySelector("[data-delivery-open]");
        if (cartDelivery) {
            cartDelivery.addEventListener("click", function () {
                clearCart();
            });
        }
    }

    /* ----------------------------------------------------------------------
       Product page: size selection, quantity and add-to-cart
       ---------------------------------------------------------------------- */
    function initProduct() {
        var root = document.querySelector("[data-product-cart]");
        if (!root) {
            return;
        }

        var tiles = Array.prototype.slice.call(root.querySelectorAll("[data-variant-select]"));
        var nameNode = root.querySelector("[data-selected-name]");
        var priceNode = root.querySelector("[data-selected-price]");
        var qtyNode = root.querySelector("[data-qty-value]");
        var whatsappLink = root.querySelector("[data-whatsapp-order]");
        var addButton = root.querySelector("[data-add-to-cart]");
        var qty = 1;
        var productUrl = absoluteUrl(root.getAttribute("data-product-url"));

        function currentVariant() {
            var selected = tiles.find(function (tile) {
                return tile.classList.contains("is-selected") && !tile.disabled;
            });

            if (selected) {
                return {
                    id: selected.getAttribute("data-variant-id"),
                    name: selected.getAttribute("data-variant-name"),
                    price: Math.round(Number(selected.getAttribute("data-variant-price")) || 0)
                };
            }

            return {
                id: 0,
                name: "",
                price: Math.round(Number(root.getAttribute("data-product-price")) || 0)
            };
        }

        function updateSelectedPrice() {
            if (!priceNode) {
                return;
            }

            var price = currentVariant().price;
            priceNode.innerHTML = money(price * qty) + ' <small>ر.ي</small>';
        }

        function updateWhatsapp() {
            if (!whatsappLink || !config.whatsappDigits) {
                return;
            }

            var variant = currentVariant();
            var productName = root.getAttribute("data-product-name") || "منتج";
            var text = "مرحبا ايسكريم ملاي التواهي، أرغب بطلب: " + productName
                + (variant.name ? " - " + variant.name : "")
                + " - الكمية: " + qty
                + (productUrl ? "\n" + productUrl : "");

            whatsappLink.href = whatsappHref(text);
        }

        function updateQty(value) {
            qty = Math.max(1, Math.min(99, value));
            if (qtyNode) {
                qtyNode.textContent = String(qty);
            }
            updateSelectedPrice();
            updateWhatsapp();
        }

        // Switching package or finishing an add-to-cart starts from one piece again.
        function resetQty() {
            qty = 1;
            if (qtyNode) {
                qtyNode.textContent = "1";
            }
            updateSelectedPrice();
            updateWhatsapp();
        }

        tiles.forEach(function (tile) {
            tile.addEventListener("click", function () {
                if (tile.disabled) {
                    return;
                }

                tiles.forEach(function (other) {
                    other.classList.remove("is-selected");
                    other.setAttribute("aria-pressed", "false");
                });

                tile.classList.add("is-selected");
                tile.setAttribute("aria-pressed", "true");

                if (nameNode) {
                    nameNode.textContent = tile.getAttribute("data-variant-name") || "";
                }
                resetQty();
            });
        });

        var minus = root.querySelector("[data-qty-minus]");
        var plus = root.querySelector("[data-qty-plus]");
        if (minus) {
            minus.addEventListener("click", function () { updateQty(qty - 1); });
        }
        if (plus) {
            plus.addEventListener("click", function () { updateQty(qty + 1); });
        }

        if (addButton) {
            addButton.addEventListener("click", function () {
                var variant = currentVariant();
                var key = root.getAttribute("data-product-id") + ":" + (variant.id || 0);

                addItem({
                    key: key,
                    productId: root.getAttribute("data-product-id"),
                    productName: root.getAttribute("data-product-name") || "منتج",
                    productUrl: productUrl || "#",
                    variantId: variant.id,
                    variantName: variant.name,
                    price: variant.price,
                    qty: qty
                });

                resetQty();

                var original = addButton.innerHTML;
                addButton.innerHTML = '<i class="fas fa-check"></i> تمت الإضافة للسلة';
                window.setTimeout(function () {
                    addButton.innerHTML = original;
                }, 1600);
            });
        }

        // Show the calculated total immediately, including the default quantity.
        updateSelectedPrice();
        updateWhatsapp();
    }

    /* ----------------------------------------------------------------------
       Quick order chooser: header and offer buttons open this instead of
       navigating straight to the menu.
       ---------------------------------------------------------------------- */
    function initQuickOrder() {
        var modal = document.getElementById("quickOrderModal");
        var openers = document.querySelectorAll("[data-quick-order-open]");

        if (!modal || !openers.length) {
            return;
        }

        var lastFocused = null;
        var deliveryButton = modal.querySelector("[data-quick-delivery]");

        function open(event) {
            if (event) {
                event.preventDefault();
            }

            var showDelivery = !!(event && event.currentTarget &&
                event.currentTarget.getAttribute("data-quick-order-open") === "delivery");
            if (deliveryButton) {
                deliveryButton.hidden = !showDelivery;
            }

            lastFocused = document.activeElement;
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            document.body.classList.add("quick-order-open");

            var firstAction = modal.querySelector(".quick-order-actions button:not([hidden]), .quick-order-actions a:not([hidden])");
            if (firstAction) {
                firstAction.focus({ preventScroll: true });
            }
        }

        function close(event) {
            if (event) {
                event.preventDefault();
            }

            if (!modal.classList.contains("is-open")) {
                return;
            }

            modal.classList.remove("is-open");
            modal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("quick-order-open");

            if (lastFocused && typeof lastFocused.focus === "function") {
                lastFocused.focus({ preventScroll: true });
            }
        }

        openers.forEach(function (opener) {
            opener.addEventListener("click", open);
        });

        modal.querySelectorAll("[data-quick-close]").forEach(function (closer) {
            closer.addEventListener("click", close);
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && modal.classList.contains("is-open")) {
                close();
            }
        });

        var whatsappLink = modal.querySelector("[data-quick-whatsapp]");
        if (whatsappLink) {
            whatsappLink.addEventListener("click", function () {
                var href = this.href;
                clearCart();
                this.href = href;
                close();
            });
        }

        if (deliveryButton) {
            deliveryButton.addEventListener("click", function () {
                clearCart();
                close();

                var deliveryOpener = document.querySelector("[data-delivery-open]");
                if (deliveryOpener) {
                    deliveryOpener.click();
                }
            });
        }
    }

    function boot() {
        initDrawer();
        initQuickOrder();
        initProduct();
        render();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
